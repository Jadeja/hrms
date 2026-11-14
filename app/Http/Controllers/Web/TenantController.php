<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Patch;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;

#[Prefix('tenants')]
#[Middleware(['web', 'auth', 'tenant', 'role:System Admin'])]
class TenantController extends Controller
{
    #[Get('', name: 'tenants.index')]
    public function index(): Response
    {
        $tenants = Tenant::withCount('users')->latest()->paginate(10);

        return Inertia::render('tenants/index', [
            'tenants' => $tenants,
        ]);
    }

    #[Post('', name: 'tenants.store')]
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'domain' => ['required', 'string', 'max:255', 'unique:tenants,domain'],
            'timezone' => ['required', 'string', 'timezone'],
            'early_checkout_enabled' => ['sometimes', 'boolean'],
        ]);

        Tenant::create($validated);

        return back()->with('success', 'Tenant company created successfully!');
    }

    #[Patch('{tenant}/toggle-early-checkout', name: 'tenants.toggle-early-checkout')]
    public function toggleEarlyCheckout(Tenant $tenant): RedirectResponse
    {
        $tenant->update([
            'early_checkout_enabled' => ! $tenant->early_checkout_enabled,
        ]);

        $status = $tenant->early_checkout_enabled ? 'enabled' : 'disabled';

        return back()->with('success', "3-Hour early checkout has been {$status} for {$tenant->name}.");
    }
}
