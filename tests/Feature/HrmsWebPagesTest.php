<?php

declare(strict_types=1);

use App\Enums\LeaveStatus;
use App\Enums\LeaveType;
use App\Models\Attendance;
use App\Models\CompanyHoliday;
use App\Models\EmployeeDocument;
use App\Models\LeaveBalance;
use App\Models\LeaveRequest;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);

    $this->tenant = Tenant::factory()->create();

    $this->employee = User::factory()->forTenant($this->tenant)->asEmployee()->create();
    $this->hrAdmin = User::factory()->forTenant($this->tenant)->asHrAdmin()->create();
    $this->systemAdmin = User::factory()->asSystemAdmin()->create(['tenant_id' => $this->tenant->id]);

    // Initialize balances for employee
    LeaveBalance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'leave_type' => LeaveType::Casual->value,
        'total_days' => 12.0,
        'used_days' => 0.0,
    ]);
});

test('employee can visit dashboard and attendance pages', function (): void {
    $this->actingAs($this->employee)
        ->get('/dashboard')
        ->assertOk();

    $this->actingAs($this->employee)
        ->get('/attendance')
        ->assertOk();
});

test('employee can clock in and clock out via web routes', function (): void {
    $response = $this->actingAs($this->employee)
        ->post('/attendance/check-in', [
            'notes' => 'Working from desk #1',
        ]);

    $attendance = Attendance::where('user_id', $this->employee->id)->latest()->first();
    expect($attendance)->not->toBeNull()
        ->and($attendance->notes)->toBe('Working from desk #1')
        ->and($attendance->tenant_id)->toBe($this->tenant->id);

    // Clock out
    $response = $this->actingAs($this->employee)
        ->post('/attendance/check-out');

    $response->assertSessionHas('success');

    $attendance = Attendance::where('user_id', $this->employee->id)->latest()->first();
    expect($attendance->check_out_at)->not->toBeNull();
});

test('employee can visit leaves page and submit leave request', function (): void {
    $this->actingAs($this->employee)
        ->get('/leaves')
        ->assertOk();

    $startDate = Carbon::tomorrow()->toDateString();
    $endDate = Carbon::tomorrow()->addDays(2)->toDateString();

    $response = $this->actingAs($this->employee)
        ->post('/leaves/requests', [
            'leave_type' => LeaveType::Casual->value,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'reason' => 'Family vacation',
        ]);

    $response->assertSessionHas('success');

    $this->assertDatabaseHas('leave_requests', [
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'leave_type' => LeaveType::Casual->value,
        'days' => 3.0,
        'status' => LeaveStatus::Pending->value,
    ]);
});

test('hr admin can approve leave request via web routes', function (): void {
    $leaveRequest = LeaveRequest::factory()->create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'leave_type' => LeaveType::Casual->value,
        'days' => 2.0,
        'status' => LeaveStatus::Pending->value,
    ]);

    $response = $this->actingAs($this->hrAdmin)
        ->post("/leaves/requests/{$leaveRequest->id}/approve");

    $response->assertSessionHas('success');

    expect($leaveRequest->fresh()->status)->toBe(LeaveStatus::Approved);
});

test('employee cannot access employee directory or reports', function (): void {
    $this->actingAs($this->employee)
        ->get('/employees')
        ->assertForbidden();

    $this->actingAs($this->employee)
        ->get('/reports')
        ->assertForbidden();

    $this->actingAs($this->employee)
        ->get('/tenants')
        ->assertForbidden();
});

test('hr admin can access employee directory and reports', function (): void {
    $this->actingAs($this->hrAdmin)
        ->get('/employees')
        ->assertOk();

    $this->actingAs($this->hrAdmin)
        ->get('/reports')
        ->assertOk();
});

test('system admin can access tenant administration page', function (): void {
    $this->actingAs($this->systemAdmin)
        ->get('/tenants')
        ->assertOk();
});

test('hr admin can delete company holiday via web route', function (): void {
    $holiday = CompanyHoliday::create([
        'tenant_id' => $this->tenant->id,
        'name' => 'Test Holiday',
        'date' => '2026-11-15',
    ]);

    $response = $this->actingAs($this->hrAdmin)
        ->delete("/holidays/{$holiday->id}");

    $response->assertSessionHas('success');
    expect(CompanyHoliday::find($holiday->id))->toBeNull();
});

test('hr admin can update employee details including shift timing', function (): void {
    $response = $this->actingAs($this->hrAdmin)
        ->put("/employees/{$this->employee->id}", [
            'name' => 'Jane Updated',
            'email' => 'jane.updated@hrms.test',
            'role' => 'Employee',
            'shift' => 'Morning Shift (07:00 AM - 04:00 PM)',
        ]);

    $response->assertSessionHas('success');

    $this->employee->refresh();
    expect($this->employee->name)->toBe('Jane Updated')
        ->and($this->employee->email)->toBe('jane.updated@hrms.test')
        ->and($this->employee->shift)->toBe('Morning Shift (07:00 AM - 04:00 PM)');
});

test('employee can cancel their own pending leave request', function (): void {
    $leaveRequest = LeaveRequest::factory()->create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'leave_type' => LeaveType::Casual->value,
        'days' => 2.0,
        'status' => LeaveStatus::Pending->value,
    ]);

    $response = $this->actingAs($this->employee)
        ->delete("/leaves/requests/{$leaveRequest->id}");

    $response->assertSessionHas('success');
    expect(LeaveRequest::find($leaveRequest->id))->toBeNull();
});

test('hr admin can cancel approved leave request and restore balance', function (): void {
    $balance = LeaveBalance::where('user_id', $this->employee->id)
        ->where('leave_type', LeaveType::Casual->value)
        ->first();
    $balance->update(['used_days' => 3.0]);

    $leaveRequest = LeaveRequest::factory()->create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'leave_type' => LeaveType::Casual->value,
        'days' => 3.0,
        'status' => LeaveStatus::Approved->value,
    ]);

    $response = $this->actingAs($this->hrAdmin)
        ->delete("/leaves/requests/{$leaveRequest->id}");

    $response->assertSessionHas('success');
    expect(LeaveRequest::find($leaveRequest->id))->toBeNull();

    $balance->refresh();
    expect((float) $balance->used_days)->toBe(0.0);
});

test('employee can view my team page and see reporting officer and teammates', function (): void {
    $this->employee->update([
        'manager_id' => $this->hrAdmin->id,
        'department' => 'Engineering',
        'job_title' => 'Software Engineer',
    ]);

    $colleague = User::factory()->forTenant($this->tenant)->asEmployee()->create([
        'name' => 'Colleague One',
        'manager_id' => $this->hrAdmin->id,
        'department' => 'Engineering',
        'job_title' => 'QA Specialist',
    ]);

    $response = $this->actingAs($this->employee)
        ->get('/team');

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('team/index')
        ->has('manager')
        ->where('manager.name', $this->hrAdmin->name)
        ->has('directReports')
        ->has('members')
        ->has('departments')
    );
});

test('employee can view daily in and out punch records on attendance page', function (): void {
    Attendance::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'date' => Carbon::now()->toDateString(),
        'check_in_at' => Carbon::now()->setTime(9, 5, 0),
        'check_out_at' => Carbon::now()->setTime(18, 5, 0),
        'total_hours' => 9.0,
        'status' => 'present',
    ]);

    $response = $this->actingAs($this->employee)
        ->get('/attendance');

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('attendance/index')
        ->has('myDailyPunchRecords')
        ->has('monthlyStats')
        ->where('monthlyStats.days_present', 1)
    );
});

test('employee can view documents vault and upload documents', function (): void {
    Storage::fake('public');

    $response = $this->actingAs($this->employee)
        ->get('/documents');

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('documents/index')
        ->has('documents')
        ->has('categoryCounts')
    );

    // Upload an identity document
    $file = UploadedFile::fake()->create('passport_copy.pdf', 500, 'application/pdf');

    $uploadResponse = $this->actingAs($this->employee)
        ->post('/documents', [
            'category' => 'identity',
            'title' => 'Passport Copy',
            'document_number' => 'Z12345678',
            'expiry_date' => Carbon::today()->addYears(5)->toDateString(),
            'notes' => 'Renewed last month',
            'file' => $file,
        ]);

    $uploadResponse->assertSessionHas('success');

    $document = EmployeeDocument::where('user_id', $this->employee->id)->first();
    expect($document)->not->toBeNull()
        ->and($document->category)->toBe('identity')
        ->and($document->title)->toBe('Passport Copy')
        ->and($document->document_number)->toBe('Z12345678')
        ->and($document->tenant_id)->toBe($this->tenant->id);

    Storage::disk('public')->assertExists($document->file_path);
});

test('employee can download their own uploaded document', function (): void {
    Storage::fake('public');

    $file = UploadedFile::fake()->create('degree_certificate.pdf', 300, 'application/pdf');
    $path = $file->store('documents/'.$this->tenant->id, 'public');

    $document = EmployeeDocument::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'uploaded_by_id' => $this->employee->id,
        'category' => 'education',
        'title' => 'Degree Certificate',
        'file_path' => $path,
        'file_name' => 'degree_certificate.pdf',
        'file_size' => 300000,
        'file_type' => 'application/pdf',
        'status' => 'verified',
    ]);

    $response = $this->actingAs($this->employee)
        ->get("/documents/{$document->id}/download");

    $response->assertOk();
    $response->assertDownload('degree_certificate.pdf');
});

test('tenant isolation prevents accessing or downloading documents across tenants', function (): void {
    Storage::fake('public');

    $otherTenant = Tenant::factory()->create();
    $otherUser = User::factory()->forTenant($otherTenant)->asEmployee()->create();

    $file = UploadedFile::fake()->create('confidential_tax.pdf', 200, 'application/pdf');
    $path = $file->store('documents/'.$otherTenant->id, 'public');

    $otherDoc = EmployeeDocument::withoutGlobalScopes()->create([
        'tenant_id' => $otherTenant->id,
        'user_id' => $otherUser->id,
        'uploaded_by_id' => $otherUser->id,
        'category' => 'financial',
        'title' => 'Tax Return 2025',
        'file_path' => $path,
        'file_name' => 'confidential_tax.pdf',
        'file_size' => 200000,
        'file_type' => 'application/pdf',
        'status' => 'verified',
    ]);

    // Employee from first tenant attempts to download or delete other tenant's document
    $response = $this->actingAs($this->employee)
        ->get("/documents/{$otherDoc->id}/download");

    expect(in_array($response->status(), [403, 404], true))->toBeTrue();

    $delResponse = $this->actingAs($this->employee)
        ->delete("/documents/{$otherDoc->id}");

    expect(in_array($delResponse->status(), [403, 404], true))->toBeTrue();
    expect(EmployeeDocument::withoutGlobalScopes()->find($otherDoc->id))->not->toBeNull();
});

test('employee can delete their own document and hr admin can update status', function (): void {
    Storage::fake('public');

    $file = UploadedFile::fake()->create('reference_letter.pdf', 150, 'application/pdf');
    $path = $file->store('documents/'.$this->tenant->id, 'public');

    $document = EmployeeDocument::create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $this->employee->id,
        'uploaded_by_id' => $this->employee->id,
        'category' => 'reference',
        'title' => 'Previous Employer Letter',
        'file_path' => $path,
        'file_name' => 'reference_letter.pdf',
        'file_size' => 150000,
        'file_type' => 'application/pdf',
        'status' => 'pending',
    ]);

    // HR admin updates status to verified
    $statusResponse = $this->actingAs($this->hrAdmin)
        ->patch("/documents/{$document->id}/status", [
            'status' => 'verified',
        ]);

    $statusResponse->assertSessionHas('success');
    expect($document->fresh()->status)->toBe('verified');

    // Employee deletes their document
    $delResponse = $this->actingAs($this->employee)
        ->delete("/documents/{$document->id}");

    $delResponse->assertSessionHas('success');
    expect(EmployeeDocument::find($document->id))->toBeNull();
});

test('employee clocking in twice redirects back with error instead of plain json', function (): void {
    $this->actingAs($this->employee)
        ->post('/attendance/check-in', [
            'notes' => 'First check in',
        ]);

    $secondResponse = $this->actingAs($this->employee)
        ->post('/attendance/check-in', [
            'notes' => 'Second check in',
        ]);

    $secondResponse->assertRedirect();
    $secondResponse->assertSessionHas('error', 'You have already checked in for today.');
});

test('employee only sees their own department team and monthly department day-offs', function (): void {
    $this->hrAdmin->update(['department' => 'Human Resources']);
    $this->systemAdmin->update(['department' => 'Executive']);

    $this->employee->update([
        'manager_id' => $this->hrAdmin->id,
        'department' => 'Engineering',
        'job_title' => 'Software Engineer',
    ]);

    $engColleague = User::factory()->forTenant($this->tenant)->asEmployee()->create([
        'name' => 'Eng Teammate',
        'department' => 'Engineering',
        'manager_id' => $this->hrAdmin->id,
    ]);

    $salesColleague = User::factory()->forTenant($this->tenant)->asEmployee()->create([
        'name' => 'Sales Teammate',
        'department' => 'Sales & Marketing',
    ]);

    LeaveRequest::factory()->create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $engColleague->id,
        'leave_type' => LeaveType::Casual->value,
        'start_date' => '2026-12-20',
        'end_date' => '2026-12-22',
        'days' => 3,
        'status' => LeaveStatus::Approved->value,
    ]);

    LeaveRequest::factory()->create([
        'tenant_id' => $this->tenant->id,
        'user_id' => $salesColleague->id,
        'leave_type' => LeaveType::Casual->value,
        'start_date' => '2026-12-15',
        'end_date' => '2026-12-16',
        'days' => 2,
        'status' => LeaveStatus::Approved->value,
    ]);

    CompanyHoliday::create([
        'tenant_id' => $this->tenant->id,
        'name' => 'Year End Holiday',
        'date' => '2026-12-31',
        'is_recurring' => false,
    ]);

    // Even if an employee passes ?department=Sales & Marketing, they are scoped to Engineering
    $response = $this->actingAs($this->employee)
        ->get('/team?department=Sales+%26+Marketing&month=2026-12');

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('team/index')
        ->where('isHrOrAdmin', false)
        ->where('userDepartment', 'Engineering')
        ->where('manager.name', $this->hrAdmin->name)
        ->has('members.data', 2)
        ->where('departmentDayOffs.department', 'Engineering')
        ->where('departmentDayOffs.month', '2026-12')
        ->has('departmentDayOffs.leaves', 1)
        ->where('departmentDayOffs.leaves.0.user_name', 'Eng Teammate')
        ->has('departmentDayOffs.holidays', 1)
        ->where('departmentDayOffs.holidays.0.name', 'Year End Holiday')
    );
});
