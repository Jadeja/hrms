<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\AttendanceStatus;
use App\Models\Attendance;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Attendance>
 */
class AttendanceFactory extends Factory
{
    protected $model = Attendance::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'tenant_id' => Tenant::factory(),
            'user_id' => fn (array $attributes) => User::factory()->state(['tenant_id' => $attributes['tenant_id']]),
            'date' => fake()->unique()->date(),
            'check_in_at' => now()->setTime(9, 0),
            'check_out_at' => now()->setTime(17, 0),
            'status' => AttendanceStatus::Present,
            'is_early_checkout' => false,
            'early_checkout_reason' => null,
            'notes' => fake()->optional()->sentence(),
        ];
    }

    public function earlyCheckout(?string $reason = 'Personal Appointment'): static
    {
        return $this->state(fn (array $attributes) => [
            'is_early_checkout' => true,
            'early_checkout_reason' => $reason,
        ]);
    }
}
