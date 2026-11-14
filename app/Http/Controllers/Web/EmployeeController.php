<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\RoleEnum;
use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Models\User;
use App\Services\User\CreateUserService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;
use Spatie\RouteAttributes\Attributes\Put;

#[Prefix('employees')]
#[Middleware(['web', 'auth', 'tenant', 'role:System Admin|HR Admin'])]
class EmployeeController extends Controller
{
    private const array AVAILABLE_SHIFTS = [
        'General Shift (09:00 AM - 06:00 PM)',
        'Morning Shift (07:00 AM - 04:00 PM)',
        'Evening Shift (01:00 PM - 10:00 PM)',
        'Night Shift (09:00 PM - 06:00 AM)',
    ];

    private const array AVAILABLE_DEPARTMENTS = [
        'Engineering',
        'Product & Design',
        'Human Resources',
        'Finance & Accounts',
        'Sales & Marketing',
        'Operations',
        'Executive',
    ];

    #[Get('', name: 'employees.index')]
    public function index(Request $request): Response
    {
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $employees = User::with(['roles', 'leaveBalances', 'manager'])
            ->where('tenant_id', $tenant->id)
            ->when($request->filled('search'), function ($q) use ($request): void {
                $search = $request->string('search')->value();
                $q->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('department', 'like', "%{$search}%")
                        ->orWhere('job_title', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('role'), function ($q) use ($request): void {
                $q->role($request->string('role')->value());
            })
            ->latest()
            ->paginate(12)
            ->through(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'shift' => $user->shift ?? self::AVAILABLE_SHIFTS[0],
                'department' => $user->department ?? 'General',
                'job_title' => $user->job_title ?? 'Team Member',
                'manager_id' => $user->manager_id,
                'manager' => $user->manager ? [
                    'id' => $user->manager->id,
                    'name' => $user->manager->name,
                ] : null,
                'tenant_id' => $user->tenant_id,
                'roles' => $user->roles->pluck('name')->values()->all(),
                'leave_balances' => $user->leaveBalances->map(fn ($b): array => [
                    'id' => $b->id,
                    'leave_type' => $b->leave_type,
                    'total_days' => (float) $b->total_days,
                    'used_days' => (float) $b->used_days,
                    'available_days' => (float) $b->availableDays(),
                ])->values()->all(),
                'created_at' => $user->created_at?->toIso8601String(),
            ])
            ->withQueryString();

        $roles = [RoleEnum::Employee->value, RoleEnum::HrAdmin->value];
        if ($request->user()->isSystemAdmin()) {
            $roles[] = RoleEnum::SystemAdmin->value;
        }

        $availableManagers = User::where('tenant_id', $tenant->id)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'job_title'])
            ->toArray();

        return Inertia::render('employees/index', [
            'employees' => $employees,
            'roles' => $roles,
            'availableShifts' => self::AVAILABLE_SHIFTS,
            'availableDepartments' => self::AVAILABLE_DEPARTMENTS,
            'availableManagers' => $availableManagers,
            'filters' => [
                'search' => $request->query('search'),
                'role' => $request->query('role'),
            ],
        ]);
    }

    #[Post('', name: 'employees.store')]
    public function store(Request $request, CreateUserService $service): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'string', 'in:'.implode(',', array_column(RoleEnum::cases(), 'value'))],
            'shift' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:100'],
            'job_title' => ['nullable', 'string', 'max:100'],
            'manager_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        $user = $service->execute([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => $validated['role'],
        ], (int) $tenant->id);

        if (! empty($validated['shift'])) {
            $user->shift = $validated['shift'];
        }
        if (! empty($validated['department'])) {
            $user->department = $validated['department'];
        }
        if (! empty($validated['job_title'])) {
            $user->job_title = $validated['job_title'];
        }
        if (! empty($validated['manager_id'])) {
            $user->manager_id = (int) $validated['manager_id'];
        }
        $user->save();

        return back()->with('success', 'Employee registered and profile configured successfully!');
    }

    #[Put('{user}', name: 'employees.update')]
    public function update(User $user, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8'],
            'role' => ['required', 'string', 'in:'.implode(',', array_column(RoleEnum::cases(), 'value'))],
            'shift' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:100'],
            'job_title' => ['nullable', 'string', 'max:100'],
            'manager_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        if (! empty($validated['password'])) {
            $user->password = $validated['password'];
        }
        if (! empty($validated['shift'])) {
            $user->shift = $validated['shift'];
        }
        if (isset($validated['department'])) {
            $user->department = $validated['department'];
        }
        if (isset($validated['job_title'])) {
            $user->job_title = $validated['job_title'];
        }
        if (array_key_exists('manager_id', $validated)) {
            // Prevent self-referencing
            $user->manager_id = $validated['manager_id'] && (int) $validated['manager_id'] !== $user->id
                ? (int) $validated['manager_id']
                : null;
        }
        $user->save();

        $user->syncRoles([$validated['role']]);

        return back()->with('success', "Employee {$user->name} has been updated successfully!");
    }
}
