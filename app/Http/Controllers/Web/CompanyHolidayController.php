<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\CompanyHoliday;
use App\Models\Tenant;
use App\Services\Holiday\CompanyHolidayService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Delete;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;

#[Prefix('holidays')]
#[Middleware(['web', 'auth', 'tenant'])]
class CompanyHolidayController extends Controller
{
    #[Get('', name: 'holidays.index')]
    public function index(Request $request, CompanyHolidayService $service): Response
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $year = $request->has('year') ? (int) $request->input('year') : (int) Carbon::now()->year;
        $holidays = $service->getHolidays((int) $tenant->id, $year);

        return Inertia::render('holidays/index', [
            'holidays' => $holidays,
            'year' => $year,
            'isHrOrAdmin' => $user->isHrAdmin() || $user->isSystemAdmin(),
        ]);
    }

    #[Post('', name: 'holidays.store', middleware: 'role:System Admin|HR Admin')]
    public function store(Request $request, CompanyHolidayService $service): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'is_recurring' => ['boolean'],
        ]);

        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $service->createHoliday((int) $tenant->id, [
            'name' => $validated['name'],
            'date' => $validated['date'],
            'is_recurring' => $request->boolean('is_recurring'),
        ]);

        return back()->with('success', 'Company holiday added successfully!');
    }

    #[Delete('{companyHoliday}', name: 'holidays.destroy', middleware: 'role:System Admin|HR Admin')]
    public function destroy(CompanyHoliday $companyHoliday, CompanyHolidayService $service): RedirectResponse
    {
        $service->deleteHoliday($companyHoliday);

        return back()->with('success', 'Company holiday removed.');
    }
}
