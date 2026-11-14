<?php

declare(strict_types=1);

use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\RoleSeeder;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);

    $this->tenant = Tenant::factory()->create([
        'name' => 'Acme Corp',
        'early_checkout_enabled' => false,
    ]);

    $this->systemAdmin = User::factory()->asSystemAdmin()->create(['tenant_id' => null]);
    $this->hrAdmin = User::factory()->forTenant($this->tenant)->asHrAdmin()->create();
    $this->employee = User::factory()->forTenant($this->tenant)->asEmployee()->create();
});

test('system admin can toggle early checkout for organization via web', function (): void {
    expect($this->tenant->early_checkout_enabled)->toBeFalse();

    $response = $this->actingAs($this->systemAdmin)
        ->patch("/tenants/{$this->tenant->id}/toggle-early-checkout");

    $response->assertRedirect();
    $response->assertSessionHas('success');

    expect($this->tenant->fresh()->early_checkout_enabled)->toBeTrue();

    // Toggle back to false
    $this->actingAs($this->systemAdmin)
        ->patch("/tenants/{$this->tenant->id}/toggle-early-checkout");

    expect($this->tenant->fresh()->early_checkout_enabled)->toBeFalse();
});

test('system admin can toggle early checkout for organization via api', function (): void {
    expect($this->tenant->early_checkout_enabled)->toBeFalse();

    $response = $this->actingAs($this->systemAdmin, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->patchJson("/api/v1/admin/tenants/{$this->tenant->id}/toggle-early-checkout");

    $response->assertOk()
        ->assertJsonPath('data.attributes.early_checkout_enabled', true);

    expect($this->tenant->fresh()->early_checkout_enabled)->toBeTrue();
});

test('system admin can update tenant early checkout setting via api update', function (): void {
    $response = $this->actingAs($this->systemAdmin, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->patchJson("/api/v1/admin/tenants/{$this->tenant->id}", [
            'early_checkout_enabled' => true,
        ]);

    $response->assertOk()
        ->assertJsonPath('data.attributes.early_checkout_enabled', true);

    expect($this->tenant->fresh()->early_checkout_enabled)->toBeTrue();
});

test('system admin can create tenant with early checkout enabled', function (): void {
    $response = $this->actingAs($this->systemAdmin, 'sanctum')
        ->postJson('/api/v1/admin/tenants', [
            'name' => 'Flexi Tech',
            'domain' => 'flexitech.hrms.test',
            'timezone' => 'UTC',
            'early_checkout_enabled' => true,
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.attributes.early_checkout_enabled', true);

    $created = Tenant::where('domain', 'flexitech.hrms.test')->first();
    expect($created)->not->toBeNull()
        ->and($created->early_checkout_enabled)->toBeTrue();
});

test('hr admin cannot toggle or modify early checkout setting on organization', function (): void {
    $response = $this->actingAs($this->hrAdmin, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->patchJson("/api/v1/admin/tenants/{$this->tenant->id}/toggle-early-checkout");

    $response->assertForbidden();

    $webResponse = $this->actingAs($this->hrAdmin)
        ->patch("/tenants/{$this->tenant->id}/toggle-early-checkout");

    $webResponse->assertForbidden();

    expect($this->tenant->fresh()->early_checkout_enabled)->toBeFalse();
});

test('employee cannot toggle or modify early checkout setting on organization', function (): void {
    $response = $this->actingAs($this->employee, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->patchJson("/api/v1/admin/tenants/{$this->tenant->id}/toggle-early-checkout");

    $response->assertForbidden();

    $webResponse = $this->actingAs($this->employee)
        ->patch("/tenants/{$this->tenant->id}/toggle-early-checkout");

    $webResponse->assertForbidden();

    expect($this->tenant->fresh()->early_checkout_enabled)->toBeFalse();
});

