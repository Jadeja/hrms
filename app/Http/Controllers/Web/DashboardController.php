<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\LeaveStatus;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\CompanyHoliday;
use App\Models\LeaveBalance;
use App\Models\LeaveRequest;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;

#[Middleware(['web', 'auth', 'tenant'])]
class DashboardController extends Controller
{
    #[Get('dashboard', name: 'dashboard')]
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $today = Carbon::today()->toDateString();

        $todayAttendance = Attendance::where('user_id', $user->id)
            ->whereDate('date', $today)
            ->first();

        $leaveBalances = LeaveBalance::where('user_id', $user->id)
            ->get()
            ->map(fn (LeaveBalance $balance): array => [
                'id' => $balance->id,
                'leave_type' => $balance->leave_type,
                'total_days' => (float) $balance->total_days,
                'used_days' => (float) $balance->used_days,
                'available_days' => (float) $balance->availableDays(),
            ]);

        $upcomingHolidays = CompanyHoliday::where('date', '>=', $today)
            ->orderBy('date')
            ->limit(4)
            ->get();

        $recentAttendances = Attendance::where('user_id', $user->id)
            ->latest('date')
            ->limit(5)
            ->get();

        $isHrOrAdmin = $user->isHrAdmin() || $user->isSystemAdmin();

        $stats = [
            'days_present_this_month' => Attendance::where('user_id', $user->id)
                ->whereMonth('date', Carbon::today()->month)
                ->whereYear('date', Carbon::today()->year)
                ->whereIn('status', ['present', 'half_day'])
                ->count(),
            'pending_leaves_count' => LeaveRequest::where('user_id', $user->id)
                ->where('status', LeaveStatus::Pending->value)
                ->count(),
            'total_leave_balance' => (float) $leaveBalances->sum('available_days'),
        ];

        $pendingApprovals = [];
        if ($isHrOrAdmin) {
            $stats['total_employees'] = User::where('tenant_id', $user->tenant_id)->count();
            $stats['present_today'] = Attendance::whereDate('date', $today)
                ->whereIn('status', ['present', 'half_day'])
                ->count();
            $stats['pending_approvals_count'] = LeaveRequest::where('status', LeaveStatus::Pending->value)->count();

            if ($user->isSystemAdmin()) {
                $stats['total_tenants'] = Tenant::count();
            }

            $pendingApprovals = LeaveRequest::with('user')
                ->where('status', LeaveStatus::Pending->value)
                ->latest()
                ->limit(5)
                ->get();
        }

        $currentMonthStart = Carbon::today()->startOfMonth()->toDateString();
        $currentMonthEnd = Carbon::today()->endOfMonth()->toDateString();
        $hasUsedMonthlyEarlyCheckout = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$currentMonthStart, $currentMonthEnd])
            ->where('is_early_checkout', true)
            ->exists();

        return Inertia::render('dashboard', [
            'todayAttendance' => $todayAttendance,
            'leaveBalances' => $leaveBalances,
            'upcomingHolidays' => $upcomingHolidays,
            'recentAttendances' => $recentAttendances,
            'pendingApprovals' => $pendingApprovals,
            'stats' => $stats,
            'hasUsedMonthlyEarlyCheckout' => $hasUsedMonthlyEarlyCheckout,
        ]);
    }
}
