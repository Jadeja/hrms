<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\AttendanceStatus;
use App\Exceptions\AttendanceException;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Tenant;
use App\Services\Attendance\CheckInService;
use App\Services\Attendance\CheckOutService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;

#[Prefix('attendance')]
#[Middleware(['web', 'auth', 'tenant'])]
class AttendanceController extends Controller
{
    #[Get('', name: 'attendance.index')]
    public function index(Request $request): Response
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $today = Carbon::today()->toDateString();
        $todayAttendance = Attendance::where('user_id', $user->id)
            ->whereDate('date', $today)
            ->first();

        $isHrOrAdmin = $user->isHrAdmin() || $user->isSystemAdmin();

        // Month filter for Daily In & Out Punch Records
        $selectedMonthStr = $request->input('month', Carbon::now()->format('Y-m'));
        $monthStart = Carbon::createFromFormat('Y-m', $selectedMonthStr)?->startOfMonth() ?? Carbon::now()->startOfMonth();
        $monthEnd = $monthStart->copy()->endOfMonth();

        // My Monthly In & Out Punch Records
        $myMonthlyAttendances = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->orderByDesc('date')
            ->get();

        $myDailyPunchRecords = $myMonthlyAttendances->map(function (Attendance $att) use ($user): array {
            $inTime = $att->check_in_at ? Carbon::parse($att->check_in_at) : null;
            $outTime = $att->check_out_at ? Carbon::parse($att->check_out_at) : null;
            $date = Carbon::parse($att->date);

            $hours = (float) ($att->total_hours ?? 0);
            $h = floor($hours);
            $m = round(($hours - $h) * 60);
            $formattedHours = $hours > 0 ? sprintf('%dh %02dm', (int) $h, (int) $m) : ($att->check_in_at && ! $att->check_out_at ? 'In Progress' : '—');

            $statusVal = $att->status instanceof AttendanceStatus ? $att->status->value : (string) $att->status;

            return [
                'id' => $att->id,
                'date' => $att->date instanceof Carbon ? $att->date->toDateString() : (string) $att->date,
                'formatted_date' => $date->format('M d, Y'),
                'day_name' => $date->format('l'),
                'is_weekend' => $date->isWeekend(),
                'check_in_at' => $inTime?->toIso8601String(),
                'check_in_time' => $inTime?->format('h:i A'),
                'check_out_at' => $outTime?->toIso8601String(),
                'check_out_time' => $outTime?->format('h:i A'),
                'total_hours' => $hours,
                'formatted_hours' => $formattedHours,
                'status' => $statusVal,
                'is_late' => $statusVal === 'late',
                'is_early_checkout' => (bool) $att->is_early_checkout,
                'early_checkout_reason' => $att->early_checkout_reason,
                'notes' => $att->notes,
                'shift' => $user->shift ?? 'General Shift (09:00 AM - 06:00 PM)',
            ];
        })->values()->all();

        // Monthly Summary Statistics
        $daysPresent = $myMonthlyAttendances->filter(function (Attendance $att): bool {
            $val = $att->status instanceof AttendanceStatus ? $att->status->value : (string) $att->status;

            return in_array($val, ['present', 'late'], true);
        })->count();

        $lateDays = $myMonthlyAttendances->filter(function (Attendance $att): bool {
            $val = $att->status instanceof AttendanceStatus ? $att->status->value : (string) $att->status;

            return $val === 'late';
        })->count();

        $halfDays = $myMonthlyAttendances->filter(function (Attendance $att): bool {
            $val = $att->status instanceof AttendanceStatus ? $att->status->value : (string) $att->status;

            return $val === 'half_day';
        })->count();

        $totalHours = (float) $myMonthlyAttendances->sum('total_hours');

        $onTimeDays = $myMonthlyAttendances->filter(function (Attendance $att): bool {
            $val = $att->status instanceof AttendanceStatus ? $att->status->value : (string) $att->status;

            return $val === 'present';
        })->count();

        $onTimePercentage = $daysPresent > 0 ? round(($onTimeDays / $daysPresent) * 100) : 100;
        $avgDailyHours = $daysPresent > 0 ? round($totalHours / $daysPresent, 1) : 0.0;
        $earlyCheckoutsCount = $myMonthlyAttendances->filter(fn (Attendance $att): bool => (bool) $att->is_early_checkout)->count();

        $monthlyStats = [
            'month_label' => $monthStart->format('F Y'),
            'selected_month' => $monthStart->format('Y-m'),
            'days_present' => $daysPresent,
            'late_days' => $lateDays,
            'half_days' => $halfDays,
            'early_checkouts_count' => $earlyCheckoutsCount,
            'total_hours' => round($totalHours, 1),
            'avg_daily_hours' => $avgDailyHours,
            'on_time_percentage' => $onTimePercentage,
        ];

        // Monthly early checkout check for current calendar month
        $currentMonthStart = Carbon::today()->startOfMonth()->toDateString();
        $currentMonthEnd = Carbon::today()->endOfMonth()->toDateString();
        $hasUsedMonthlyEarlyCheckout = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$currentMonthStart, $currentMonthEnd])
            ->where('is_early_checkout', true)
            ->exists();

        // Team / Org Log Query (for HR Admin & System Admin)
        $teamQuery = Attendance::with('user')->where('tenant_id', $tenant->id);

        if (! $isHrOrAdmin || ! $request->boolean('all_employees')) {
            $teamQuery->where('user_id', $user->id);
        }

        if ($request->filled('date')) {
            $teamQuery->whereDate('date', $request->string('date')->value());
        }

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $teamQuery->where('status', $request->string('status')->value());
        }

        $records = $teamQuery->latest('date')->latest('id')->paginate(15)->withQueryString();

        return Inertia::render('attendance/index', [
            'todayAttendance' => $todayAttendance,
            'records' => $records,
            'myDailyPunchRecords' => $myDailyPunchRecords,
            'monthlyStats' => $monthlyStats,
            'hasUsedMonthlyEarlyCheckout' => $hasUsedMonthlyEarlyCheckout,
            'isHrOrAdmin' => $isHrOrAdmin,
            'filters' => [
                'date' => $request->query('date'),
                'status' => $request->query('status'),
                'all_employees' => $request->boolean('all_employees'),
                'month' => $monthStart->format('Y-m'),
            ],
        ]);
    }

    #[Post('check-in', name: 'attendance.check-in')]
    public function checkIn(Request $request, CheckInService $service): RedirectResponse
    {
        $user = $request->user();

        try {
            $service->execute(
                $user,
                Carbon::now(),
                $request->input('notes')
            );

            return back()->with('success', 'You have successfully checked in!');
        } catch (AttendanceException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    #[Post('check-out', name: 'attendance.check-out')]
    public function checkOut(Request $request, CheckOutService $service): RedirectResponse
    {
        $user = $request->user();
        $isEarlyCheckout = $request->boolean('is_early_checkout');
        $reason = $request->input('early_checkout_reason');

        try {
            $service->execute(
                $user,
                Carbon::now(),
                $isEarlyCheckout,
                $reason
            );

            $msg = $isEarlyCheckout
                ? 'You have successfully checked out with your monthly 3-hour early checkout!'
                : 'You have successfully checked out!';

            return back()->with('success', $msg);
        } catch (AttendanceException $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}
