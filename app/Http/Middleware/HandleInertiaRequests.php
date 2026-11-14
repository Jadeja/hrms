<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        $user = $request->user();
        $userData = null;

        if ($user) {
            $user->loadMissing(['roles', 'tenant', 'manager']);
            $userData = [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'tenant_id' => $user->tenant_id,
                'roles' => $user->getRoleNames()->values()->all(),
                'permissions' => $user->getAllPermissions()->pluck('name')->values()->all(),
                'tenant' => $user->tenant ? [
                    'id' => $user->tenant->id,
                    'name' => $user->tenant->name,
                    'domain' => $user->tenant->domain,
                    'timezone' => $user->tenant->timezone,
                    'early_checkout_enabled' => (bool) $user->tenant->early_checkout_enabled,
                ] : null,
                'is_system_admin' => $user->isSystemAdmin(),
                'is_hr_admin' => $user->isHrAdmin(),
                'is_employee' => $user->isEmployee(),
                'shift' => $user->shift ?? 'General Shift (09:00 AM - 06:00 PM)',
                'department' => $user->department ?? 'General',
                'job_title' => $user->job_title ?? 'Team Member',
                'manager' => $user->manager ? [
                    'id' => $user->manager->id,
                    'name' => $user->manager->name,
                    'email' => $user->manager->email,
                    'job_title' => $user->manager->job_title,
                    'department' => $user->manager->department,
                    'shift' => $user->manager->shift,
                ] : null,
                'created_at' => $user->created_at?->toIso8601String(),
                'updated_at' => $user->updated_at?->toIso8601String(),
            ];
        }

        return array_merge(parent::share($request), [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $userData,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ]);
    }
}
