<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\MonthlyAttendanceReport;
use App\Models\Tenant;
use App\Services\Report\GenerateAttendanceReportService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;

#[Prefix('reports')]
#[Middleware(['web', 'auth', 'tenant', 'role:System Admin|HR Admin'])]
class ReportController extends Controller
{
    #[Get('', name: 'reports.index')]
    public function index(): Response
    {
        $reports = MonthlyAttendanceReport::latest()->paginate(10);

        return Inertia::render('reports/index', [
            'reports' => $reports,
            'currentMonth' => (int) Carbon::now()->month,
            'currentYear' => (int) Carbon::now()->year,
        ]);
    }

    #[Post('generate', name: 'reports.generate')]
    public function generate(Request $request, GenerateAttendanceReportService $service): RedirectResponse
    {
        $validated = $request->validate([
            'month' => ['required', 'integer', 'between:1,12'],
            'year' => ['required', 'integer', 'min:2020', 'max:2100'],
        ]);

        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $service->execute(
            (int) $tenant->id,
            (int) $validated['month'],
            (int) $validated['year'],
            $request->user()
        );

        return back()->with('success', 'Monthly attendance report generation has been dispatched to background queue.');
    }
}
