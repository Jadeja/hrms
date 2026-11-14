<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Tenant>
 */
class TenantFactory extends Factory
{
    protected $model = Tenant::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->company();

        return [
            'name' => $name,
            'domain' => fake()->unique()->slug().'.hrms.test',
            'timezone' => 'UTC',
            'early_checkout_enabled' => false,
        ];
    }

    public function withEarlyCheckout(): static
    {
        return $this->state(fn (array $attributes) => [
            'early_checkout_enabled' => true,
        ]);
    }
}
