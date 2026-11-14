<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\LeaveStatus;
use App\Enums\LeaveType;
use App\Exceptions\InsufficientLeaveBalanceException;
use App\Exceptions\OverlappingLeaveException;
use App\Http\Controllers\Controller;
use App\Models\LeaveBalance;
use App\Models\LeaveRequest;
use App\Models\Tenant;
use App\Services\Leave\ApproveLeaveService;
use App\Services\Leave\RejectLeaveService;
use App\Services\Leave\RequestLeaveDTO;
use App\Services\Leave\RequestLeaveService;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Delete;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;

#[Prefix('leaves')]
#[Middleware(['web', 'auth', 'tenant'])]
class LeaveController extends Controller
{
    #[Get('', name: 'leaves.index')]
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isHrOrAdmin = $user->isHrAdmin() || $user->isSystemAdmin();

        $balances = LeaveBalance::where('user_id', $user->id)
            ->get()
            ->map(fn (LeaveBalance $b): array => [
                'id' => $b->id,
                'leave_type' => $b->leave_type,
                'total_days' => (float) $b->total_days,
                'used_days' => (float) $b->used_days,
                'available_days' => (float) $b->availableDays(),
            ]);

        $myRequests = LeaveRequest::with('approver')
            ->where('user_id', $user->id)
            ->latest()
            ->paginate(10, ['*'], 'my_page')
            ->withQueryString();

        $pendingApprovals = null;
        if ($isHrOrAdmin) {
            $pendingApprovals = LeaveRequest::with('user')
                ->where('status', LeaveStatus::Pending->value)
                ->latest()
                ->paginate(10, ['*'], 'pending_page')
                ->withQueryString();
        }

        $leaveTypes = array_map(fn (LeaveType $type): string => $type->value, LeaveType::cases());

        return Inertia::render('leaves/index', [
            'balances' => $balances,
            'myRequests' => $myRequests,
            'pendingApprovals' => $pendingApprovals,
            'leaveTypes' => $leaveTypes,
            'isHrOrAdmin' => $isHrOrAdmin,
        ]);
    }

    #[Post('requests', name: 'leaves.requests.store')]
    public function storeRequest(Request $request, RequestLeaveService $service): RedirectResponse
    {
        $validated = $request->validate([
            'leave_type' => ['required', 'string', 'in:'.implode(',', array_column(LeaveType::cases(), 'value'))],
            'start_date' => ['required', 'date', 'after_or_equal:today'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $startDate = CarbonImmutable::parse($validated['start_date']);
        $endDate = CarbonImmutable::parse($validated['end_date']);
        $days = (float) ($startDate->diffInDays($endDate) + 1);

        $dto = new RequestLeaveDTO(
            userId: (int) $user->id,
            tenantId: (int) $tenant->id,
            leaveType: LeaveType::from($validated['leave_type']),
            startDate: $startDate,
            endDate: $endDate,
            days: $days,
            reason: $validated['reason'],
        );

        try {
            $service->execute($dto);
        } catch (InsufficientLeaveBalanceException|OverlappingLeaveException $e) {
            throw ValidationException::withMessages([
                'leave_type' => $e->getMessage(),
            ]);
        }

        return back()->with('success', 'Leave request submitted successfully!');
    }

    #[Post('requests/{leaveRequest}/approve', name: 'leaves.requests.approve', middleware: 'role:System Admin|HR Admin')]
    public function approve(LeaveRequest $leaveRequest, ApproveLeaveService $service, Request $request): RedirectResponse
    {
        $service->execute((int) $leaveRequest->id, $request->user());

        return back()->with('success', 'Leave request has been approved and balance updated.');
    }

    #[Post('requests/{leaveRequest}/reject', name: 'leaves.requests.reject', middleware: 'role:System Admin|HR Admin')]
    public function reject(LeaveRequest $leaveRequest, Request $request, RejectLeaveService $service): RedirectResponse
    {
        $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $service->execute(
            (int) $leaveRequest->id,
            $request->user(),
            $request->string('reason')->value()
        );

        return back()->with('success', 'Leave request has been rejected.');
    }

    #[Delete('requests/{leaveRequest}', name: 'leaves.requests.destroy')]
    public function destroy(LeaveRequest $leaveRequest, Request $request): RedirectResponse
    {
        $user = $request->user();

        // Employee can cancel their own pending request; HR Admin and System Admin can delete any
        if (! $user->isHrAdmin() && ! $user->isSystemAdmin()) {
            if ($leaveRequest->user_id !== $user->id) {
                abort(403, 'Unauthorized action.');
            }
            if ($leaveRequest->status !== LeaveStatus::Pending) {
                return back()->with('error', 'Only pending leave requests can be cancelled.');
            }
        }

        // If an approved leave request is deleted, refund the deducted balance
        if ($leaveRequest->status === LeaveStatus::Approved) {
            $balance = LeaveBalance::where('user_id', $leaveRequest->user_id)
                ->where('leave_type', $leaveRequest->leave_type->value)
                ->first();
            if ($balance) {
                $balance->used_days = max(0.0, (float) $balance->used_days - (float) $leaveRequest->days);
                $balance->save();
            }
        }

        $leaveRequest->delete();

        return back()->with('success', 'Leave request has been successfully cancelled.');
    }
}
