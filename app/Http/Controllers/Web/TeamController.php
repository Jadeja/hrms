<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\LeaveStatus;
use App\Enums\LeaveType;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\CompanyHoliday;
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

        $isHrOrAdmin = $user->isHrAdmin() || $user->isSystemAdmin();
        $userDepartment = $user->department ?? 'General';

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

        // 3. Team Members Directory
        // Employees only see their own department team; HR/System Admins can browse all departments.
        $departmentFilter = $isHrOrAdmin
            ? $request->query('department', 'all')
            : $userDepartment;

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

        // 4. Team stats (scoped to department for employees, org-wide for HR/Admin)
        $scopedUserIds = User::where('tenant_id', $tenant->id)
            ->when(! $isHrOrAdmin, fn ($q) => $q->where('department', $userDepartment))
            ->pluck('id');

        $totalMembers = $scopedUserIds->count();

        $presentTodayCount = Attendance::where('tenant_id', $tenant->id)
            ->whereIn('user_id', $scopedUserIds)
            ->whereDate('date', $today)
            ->whereNotNull('check_in_at')
            ->count();

        $onLeaveTodayCount = LeaveRequest::where('tenant_id', $tenant->id)
            ->whereIn('user_id', $scopedUserIds)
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

        $allDepartments = $isHrOrAdmin
            ? array_values(array_unique(array_merge(self::DEFAULT_DEPARTMENTS, $existingDepartments)))
            : [$userDepartment];

        // 5. Monthly Department Day-Offs (Approved leaves for the active department + company holidays in selected month)
        $selectedMonthStr = $request->string('month')->value() ?: Carbon::now()->format('Y-m');
        $monthStart = Carbon::createFromFormat('Y-m', $selectedMonthStr)?->startOfMonth() ?? Carbon::now()->startOfMonth();
        $monthEnd = $monthStart->copy()->endOfMonth();

        $activeDayOffDept = ($departmentFilter && $departmentFilter !== 'all')
            ? $departmentFilter
            : $userDepartment;

        $deptMemberIds = User::where('tenant_id', $tenant->id)
            ->where('department', $activeDayOffDept)
            ->pluck('id');

        $departmentLeaves = LeaveRequest::with('user')
            ->where('tenant_id', $tenant->id)
            ->whereIn('user_id', $deptMemberIds)
            ->where('status', LeaveStatus::Approved->value)
            ->whereDate('start_date', '<=', $monthEnd->toDateString())
            ->whereDate('end_date', '>=', $monthStart->toDateString())
            ->orderBy('start_date')
            ->get()
            ->map(function (LeaveRequest $leave): array {
                $leaveType = $leave->leave_type instanceof LeaveType
                    ? $leave->leave_type->value
                    : (string) $leave->leave_type;

                return [
                    'id' => $leave->id,
                    'user_id' => $leave->user_id,
                    'user_name' => $leave->user?->name ?? 'Team Member',
                    'job_title' => $leave->user?->job_title ?? 'Team Member',
                    'leave_type' => $leaveType,
                    'start_date' => $leave->start_date->toDateString(),
                    'end_date' => $leave->end_date->toDateString(),
                    'days' => (float) $leave->days,
                    'reason' => $leave->reason,
                ];
            })
            ->values()
            ->all();

        $monthHolidays = CompanyHoliday::where('tenant_id', $tenant->id)
            ->where(function ($q) use ($monthStart, $monthEnd): void {
                $q->where(function ($range) use ($monthStart, $monthEnd): void {
                    $range->whereDate('date', '>=', $monthStart->toDateString())
                        ->whereDate('date', '<=', $monthEnd->toDateString());
                })->orWhere(function ($rec) use ($monthStart): void {
                    $rec->where('is_recurring', true)
                        ->whereMonth('date', $monthStart->month);
                });
            })
            ->orderBy('date')
            ->get()
            ->map(fn (CompanyHoliday $holiday): array => [
                'id' => $holiday->id,
                'name' => $holiday->name,
                'date' => Carbon::createFromDate($monthStart->year, $holiday->date->month, $holiday->date->day)->toDateString(),
                'is_recurring' => (bool) $holiday->is_recurring,
            ])
            ->values()
            ->all();

        return Inertia::render('team/index', [
            'manager' => $manager,
            'directReports' => $directReports,
            'members' => $members,
            'departments' => $allDepartments,
            'isHrOrAdmin' => $isHrOrAdmin,
            'userDepartment' => $userDepartment,
            'departmentDayOffs' => [
                'department' => $activeDayOffDept,
                'month' => $monthStart->format('Y-m'),
                'month_label' => $monthStart->format('F Y'),
                'leaves' => $departmentLeaves,
                'holidays' => $monthHolidays,
            ],
            'stats' => [
                'total_members' => $totalMembers,
                'present_today' => $presentTodayCount,
                'on_leave_today' => $onLeaveTodayCount,
                'departments_count' => $isHrOrAdmin ? count($existingDepartments) : 1,
            ],
            'filters' => [
                'department' => $departmentFilter ?? 'all',
                'search' => $searchFilter,
                'month' => $monthStart->format('Y-m'),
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
