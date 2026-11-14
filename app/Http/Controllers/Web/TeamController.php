<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\LeaveStatus;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\LeaveRequest;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Prefix;

#[Prefix('team')]
#[Middleware(['web', 'auth', 'tenant'])]
class TeamController extends Controller
{
    private const array DEFAULT_DEPARTMENTS = [
        'Engineering',
        'Product & Design',
        'Human Resources',
        'Finance & Accounts',
        'Sales & Marketing',
        'Operations',
        'Executive',
    ];

    #[Get('', name: 'team.index')]
    public function index(Request $request): Response
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();
        $today = Carbon::today()->toDateString();

        // 1. Reporting Officer (Manager)
        $manager = null;
        if ($user->manager_id) {
            $managerUser = User::with('roles')->find($user->manager_id);
            if ($managerUser) {
                $managerAttendance = Attendance::where('user_id', $managerUser->id)
                    ->whereDate('date', $today)
                    ->first();

                $manager = [
                    'id' => $managerUser->id,
                    'name' => $managerUser->name,
                    'email' => $managerUser->email,
                    'department' => $managerUser->department ?? 'General',
                    'job_title' => $managerUser->job_title ?? 'Head of Department',
                    'shift' => $managerUser->shift ?? 'General Shift (09:00 AM - 06:00 PM)',
                    'roles' => $managerUser->roles->pluck('name')->values()->all(),
                    'today_status' => $this->determineWorkStatus($managerUser->id, $today, $managerAttendance),
                ];
            }
        }

        // 2. Direct Reports (Members who report to the current user)
        $directReports = User::with('roles')
            ->where('tenant_id', $tenant->id)
            ->where('manager_id', $user->id)
            ->get()
            ->map(function (User $report) use ($today): array {
                $att = Attendance::where('user_id', $report->id)
                    ->whereDate('date', $today)
                    ->first();

                return [
                    'id' => $report->id,
                    'name' => $report->name,
                    'email' => $report->email,
                    'department' => $report->department ?? 'General',
                    'job_title' => $report->job_title ?? 'Team Member',
                    'shift' => $report->shift ?? 'General Shift (09:00 AM - 06:00 PM)',
                    'roles' => $report->roles->pluck('name')->values()->all(),
                    'today_status' => $this->determineWorkStatus($report->id, $today, $att),
                ];
            });

        // 3. Organization Team Members Directory (with filters)
        $departmentFilter = $request->query('department');
        $searchFilter = $request->query('search');

        $membersQuery = User::with(['roles', 'manager'])
            ->where('tenant_id', $tenant->id)
            ->when($departmentFilter && $departmentFilter !== 'all', function ($q) use ($departmentFilter): void {
                $q->where('department', $departmentFilter);
            })
            ->when($searchFilter, function ($q) use ($searchFilter): void {
                $q->where(function ($sub) use ($searchFilter): void {
                    $sub->where('name', 'like', "%{$searchFilter}%")
                        ->orWhere('email', 'like', "%{$searchFilter}%")
                        ->orWhere('job_title', 'like', "%{$searchFilter}%");
                });
            })
            ->orderBy('name');

        $members = $membersQuery->paginate(12)
            ->through(function (User $member) use ($today, $user): array {
                $att = Attendance::where('user_id', $member->id)
                    ->whereDate('date', $today)
                    ->first();

                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'email' => $member->email,
                    'department' => $member->department ?? 'General',
                    'job_title' => $member->job_title ?? 'Team Member',
                    'shift' => $member->shift ?? 'General Shift (09:00 AM - 06:00 PM)',
                    'is_current_user' => $member->id === $user->id,
                    'roles' => $member->roles->pluck('name')->values()->all(),
                    'manager' => $member->manager ? [
                        'id' => $member->manager->id,
                        'name' => $member->manager->name,
                    ] : null,
                    'today_status' => $this->determineWorkStatus($member->id, $today, $att),
                ];
            })
            ->withQueryString();

        // 4. Team stats & dynamic department list
        $totalMembers = User::where('tenant_id', $tenant->id)->count();

        $presentTodayCount = Attendance::where('tenant_id', $tenant->id)
            ->whereDate('date', $today)
            ->whereNotNull('check_in_at')
            ->count();

        $onLeaveTodayCount = LeaveRequest::where('tenant_id', $tenant->id)
            ->where('status', LeaveStatus::Approved->value)
            ->whereDate('start_date', '<=', $today)
            ->whereDate('end_date', '>=', $today)
            ->count();

        $existingDepartments = User::where('tenant_id', $tenant->id)
            ->whereNotNull('department')
            ->distinct()
            ->pluck('department')
            ->values()
            ->all();

        $allDepartments = array_values(array_unique(array_merge(self::DEFAULT_DEPARTMENTS, $existingDepartments)));

        return Inertia::render('team/index', [
            'manager' => $manager,
            'directReports' => $directReports,
            'members' => $members,
            'departments' => $allDepartments,
            'stats' => [
                'total_members' => $totalMembers,
                'present_today' => $presentTodayCount,
                'on_leave_today' => $onLeaveTodayCount,
                'departments_count' => count($existingDepartments),
            ],
            'filters' => [
                'department' => $departmentFilter ?? 'all',
                'search' => $searchFilter,
            ],
        ]);
    }

    private function determineWorkStatus(int $userId, string $today, ?Attendance $attendance): string
    {
        if ($attendance !== null) {
            if ($attendance->check_out_at !== null) {
                return 'shift_completed';
            }
            if ($attendance->check_in_at !== null) {
                return 'clocked_in';
            }
        }

        $onLeave = LeaveRequest::where('user_id', $userId)
            ->where('status', LeaveStatus::Approved->value)
            ->whereDate('start_date', '<=', $today)
            ->whereDate('end_date', '>=', $today)
            ->exists();

        if ($onLeave) {
            return 'on_leave';
        }

        return 'offline';
    }
}
