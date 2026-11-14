<?php

declare(strict_types=1);

use App\Models\Attendance;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\RoleSeeder;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);

    $this->tenant = Tenant::factory()->create([
        'name' => 'Tech Corp',
        'early_checkout_enabled' => true,
    ]);

    $this->employee = User::factory()->forTenant($this->tenant)->asEmployee()->create();
});

test('employee can take 3-hour early checkout once a month when enabled', function (): void {
    Carbon::setTestNow('2026-10-12 09:00:00');

    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-12',
        'check_in_at' => now(),
        'status' => 'present',
    ]);

    Carbon::setTestNow('2026-10-12 15:00:00');

    $response = $this->actingAs($this->employee, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->postJson('/api/v1/attendance/check-out', [
            'is_early_checkout' => true,
            'early_checkout_reason' => 'Doctor appointment',
        ]);

    $response->assertOk()
        ->assertJsonPath('data.attributes.is_early_checkout', true)
        ->assertJsonPath('data.attributes.early_checkout_reason', 'Doctor appointment')
        ->assertJsonPath('data.attributes.total_hours', 6);

    $record = Attendance::where('user_id', $this->employee->id)->whereDate('date', '2026-10-12')->first();
    expect($record->is_early_checkout)->toBeTrue()
        ->and($record->early_checkout_reason)->toBe('Doctor appointment');
});

test('employee cannot take early checkout if organization has disabled it', function (): void {
    $this->tenant->update(['early_checkout_enabled' => false]);

    Carbon::setTestNow('2026-10-12 09:00:00');

    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-12',
        'check_in_at' => now(),
        'status' => 'present',
    ]);

    Carbon::setTestNow('2026-10-12 15:00:00');

    $response = $this->actingAs($this->employee, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->postJson('/api/v1/attendance/check-out', [
            'is_early_checkout' => true,
            'early_checkout_reason' => 'Leaving early',
        ]);

    $response->assertUnprocessable()
        ->assertJsonValidationErrors(['attendance'])
        ->assertJsonPath('errors.attendance.0', '3-hour early checkout is not enabled for your organization.');
});

test('employee cannot take early checkout more than once in the same month', function (): void {
    // First early checkout on Oct 5
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-05',
        'check_in_at' => Carbon::parse('2026-10-05 09:00:00'),
        'check_out_at' => Carbon::parse('2026-10-05 15:00:00'),
        'is_early_checkout' => true,
        'early_checkout_reason' => 'First early checkout of October',
        'status' => 'present',
    ]);

    // Second check-in on Oct 20
    Carbon::setTestNow('2026-10-20 09:00:00');
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-20',
        'check_in_at' => now(),
        'status' => 'present',
    ]);

    // Attempt second early checkout in October
    Carbon::setTestNow('2026-10-20 15:00:00');
    $response = $this->actingAs($this->employee, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->postJson('/api/v1/attendance/check-out', [
            'is_early_checkout' => true,
            'early_checkout_reason' => 'Second early checkout attempt',
        ]);

    $response->assertUnprocessable()
        ->assertJsonValidationErrors(['attendance'])
        ->assertJsonPath('errors.attendance.0', 'You have already used your monthly 3-hour early checkout for this month.');
});

test('employee can do regular check out even after taking monthly early checkout earlier', function (): void {
    // Used early checkout on Oct 5
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-05',
        'check_in_at' => Carbon::parse('2026-10-05 09:00:00'),
        'check_out_at' => Carbon::parse('2026-10-05 15:00:00'),
        'is_early_checkout' => true,
        'early_checkout_reason' => 'First early checkout of October',
        'status' => 'present',
    ]);

    // Regular check-in on Oct 20
    Carbon::setTestNow('2026-10-20 09:00:00');
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-20',
        'check_in_at' => now(),
        'status' => 'present',
    ]);

    // Standard checkout on Oct 20 (is_early_checkout is false)
    Carbon::setTestNow('2026-10-20 18:00:00');
    $response = $this->actingAs($this->employee, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->postJson('/api/v1/attendance/check-out', [
            'is_early_checkout' => false,
        ]);

    $response->assertOk()
        ->assertJsonPath('data.attributes.is_early_checkout', false);

    $record = Attendance::where('user_id', $this->employee->id)->whereDate('date', '2026-10-20')->first();
    expect($record->is_early_checkout)->toBeFalse()
        ->and($record->check_out_at)->not->toBeNull();
});

test('monthly early checkout allowance resets in the next calendar month', function (): void {
    // Early checkout in October
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-15',
        'check_in_at' => Carbon::parse('2026-10-15 09:00:00'),
        'check_out_at' => Carbon::parse('2026-10-15 15:00:00'),
        'is_early_checkout' => true,
        'early_checkout_reason' => 'October early checkout',
        'status' => 'present',
    ]);

    // Check-in in November
    Carbon::setTestNow('2026-11-05 09:00:00');
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-11-05',
        'check_in_at' => now(),
        'status' => 'present',
    ]);

    // November early checkout succeeds
    Carbon::setTestNow('2026-11-05 15:00:00');
    $response = $this->actingAs($this->employee, 'sanctum')
        ->withHeader('X-Tenant-ID', (string) $this->tenant->id)
        ->postJson('/api/v1/attendance/check-out', [
            'is_early_checkout' => true,
            'early_checkout_reason' => 'November early checkout',
        ]);

    $response->assertOk()
        ->assertJsonPath('data.attributes.is_early_checkout', true);
});

test('web route handles early checkout and flash message correctly', function (): void {
    Carbon::setTestNow('2026-10-12 09:00:00');

    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => '2026-10-12',
        'check_in_at' => now(),
        'status' => 'present',
    ]);

    Carbon::setTestNow('2026-10-12 15:00:00');

    $response = $this->actingAs($this->employee)
        ->post('/attendance/check-out', [
            'is_early_checkout' => '1',
            'early_checkout_reason' => 'Dentist appointment',
        ]);

    $response->assertRedirect();
    $response->assertSessionHas('success', 'You have successfully checked out with your monthly 3-hour early checkout!');

    $record = Attendance::where('user_id', $this->employee->id)->whereDate('date', '2026-10-12')->first();
    expect($record->is_early_checkout)->toBeTrue();
});

