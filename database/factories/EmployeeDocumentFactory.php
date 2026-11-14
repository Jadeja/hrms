<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\EmployeeDocument;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EmployeeDocument>
 */
class EmployeeDocumentFactory extends Factory
{
    protected $model = EmployeeDocument::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $categories = ['identity', 'financial', 'education', 'reference'];
        $category = fake()->randomElement($categories);

        return [
            'tenant_id' => Tenant::factory(),
            'user_id' => User::factory(),
            'uploaded_by_id' => User::factory(),
            'category' => $category,
            'title' => fake()->words(2, true).' Document',
            'document_number' => fake()->bothify('DOC-####-????'),
            'file_path' => 'documents/test.pdf',
            'file_name' => 'sample_doc.pdf',
            'file_size' => fake()->numberBetween(100000, 2000000),
            'file_type' => 'application/pdf',
            'expiry_date' => fake()->optional()->dateTimeBetween('+1 year', '+5 years'),
            'status' => 'verified',
            'notes' => fake()->optional()->sentence(),
        ];
    }
}
