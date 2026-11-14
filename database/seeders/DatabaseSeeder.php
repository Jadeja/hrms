<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\LeaveType;
use App\Enums\RoleEnum;
use App\Models\CompanyHoliday;
use App\Models\EmployeeDocument;
use App\Models\LeaveBalance;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(RoleSeeder::class);

        $tenant = Tenant::firstOrCreate(
            ['domain' => 'acme.hrms.test'],
            ['name' => 'Acme Corporation', 'timezone' => 'UTC']
        );

        // System Admin
        $admin = User::firstOrCreate(
            ['email' => 'admin@hrms.test'],
            [
                'name' => 'System Admin',
                'password' => 'password',
                'tenant_id' => $tenant->id,
                'department' => 'Executive',
                'job_title' => 'Chief Technology Officer',
            ]
        );
        $admin->syncRoles([RoleEnum::SystemAdmin->value]);

        // HR Admin (Reporting Officer for the team)
        $hrAdmin = User::firstOrCreate(
            ['email' => 'hr@hrms.test'],
            [
                'name' => 'Sarah Connor (HR Admin)',
                'password' => 'password',
                'tenant_id' => $tenant->id,
                'department' => 'Human Resources',
                'job_title' => 'Head of People Operations',
            ]
        );
        $hrAdmin->syncRoles([RoleEnum::HrAdmin->value]);

        // Employee (Reports to Sarah Connor)
        $employee = User::firstOrCreate(
            ['email' => 'employee@hrms.test'],
            [
                'name' => 'Alex Morgan',
                'password' => 'password',
                'tenant_id' => $tenant->id,
                'department' => 'Engineering',
                'job_title' => 'Senior Full-Stack Engineer',
                'manager_id' => $hrAdmin->id,
            ]
        );
        $employee->syncRoles([RoleEnum::Employee->value]);
        $employee->manager_id = $hrAdmin->id;
        $employee->department = 'Engineering';
        $employee->job_title = 'Senior Full-Stack Engineer';
        $employee->save();

        $hrAdmin->department = 'Human Resources';
        $hrAdmin->job_title = 'Head of People Operations';
        $hrAdmin->save();

        // Additional Team Members in the tenant
        $david = User::firstOrCreate(
            ['email' => 'david@hrms.test'],
            [
                'name' => 'David Kim',
                'password' => 'password',
                'tenant_id' => $tenant->id,
                'department' => 'Engineering',
                'job_title' => 'Frontend UI/UX Engineer',
                'manager_id' => $hrAdmin->id,
            ]
        );
        $david->syncRoles([RoleEnum::Employee->value]);

        $priya = User::firstOrCreate(
            ['email' => 'priya@hrms.test'],
            [
                'name' => 'Priya Patel',
                'password' => 'password',
                'tenant_id' => $tenant->id,
                'department' => 'Product & Design',
                'job_title' => 'Lead Product Designer',
                'manager_id' => $hrAdmin->id,
            ]
        );
        $priya->syncRoles([RoleEnum::Employee->value]);

        // Initialize leave balances for users in tenant
        $defaultBalances = [
            LeaveType::Casual->value => 12.0,
            LeaveType::Sick->value => 10.0,
            LeaveType::Annual->value => 15.0,
            LeaveType::Unpaid->value => 30.0,
        ];

        foreach ([$employee, $hrAdmin, $david, $priya] as $user) {
            foreach ($defaultBalances as $type => $days) {
                LeaveBalance::firstOrCreate(
                    [
                        'tenant_id' => $tenant->id,
                        'user_id' => $user->id,
                        'leave_type' => $type,
                    ],
                    [
                        'total_days' => $days,
                        'used_days' => 0.0,
                    ]
                );
            }
        }

        // Sample Employee Documents for Alex Morgan (Identity, Financial, Education, Reference)
        $sampleDocs = [
            [
                'category' => 'identity',
                'title' => 'National Passport (Official Copy)',
                'document_number' => 'PASS-9821-432A',
                'file_name' => 'alex_morgan_passport.pdf',
                'file_size' => 1420000,
                'file_type' => 'application/pdf',
                'expiry_date' => '2032-08-15',
                'status' => 'verified',
                'notes' => 'Government issued passport verified by HR',
            ],
            [
                'category' => 'financial',
                'title' => 'Bank Account Verification & Cancelled Cheque',
                'document_number' => 'CHQ-5521-9011',
                'file_name' => 'cancelled_cheque_chase.pdf',
                'file_size' => 840000,
                'file_type' => 'application/pdf',
                'expiry_date' => null,
                'status' => 'verified',
                'notes' => 'For direct monthly salary deposits',
            ],
            [
                'category' => 'education',
                'title' => 'B.S. in Computer Science Degree Certificate',
                'document_number' => 'DEG-CS-2022-88',
                'file_name' => 'bachelor_degree_cs.pdf',
                'file_size' => 2100000,
                'file_type' => 'application/pdf',
                'expiry_date' => null,
                'status' => 'verified',
                'notes' => 'Graduated with First Class Honours',
            ],
            [
                'category' => 'reference',
                'title' => 'Previous Employment Relieving & Experience Letter',
                'document_number' => 'EXP-2024-REF-01',
                'file_name' => 'relieving_letter_techcorp.pdf',
                'file_size' => 620000,
                'file_type' => 'application/pdf',
                'expiry_date' => null,
                'status' => 'verified',
                'notes' => 'Reference verified with previous employer',
            ],
        ];

        foreach ($sampleDocs as $doc) {
            EmployeeDocument::firstOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'user_id' => $employee->id,
                    'title' => $doc['title'],
                ],
                [
                    'uploaded_by_id' => $hrAdmin->id,
                    'category' => $doc['category'],
                    'document_number' => $doc['document_number'],
                    'file_path' => 'documents/samples/'.$doc['file_name'],
                    'file_name' => $doc['file_name'],
                    'file_size' => $doc['file_size'],
                    'file_type' => $doc['file_type'],
                    'expiry_date' => $doc['expiry_date'],
                    'status' => $doc['status'],
                    'notes' => $doc['notes'],
                ]
            );
        }

        // Sample company holidays
        $holidays = [
            ['name' => 'New Year\'s Day', 'date' => '2026-01-01', 'is_recurring' => true],
            ['name' => 'Memorial Day', 'date' => '2026-05-25', 'is_recurring' => false],
            ['name' => 'Independence Day', 'date' => '2026-07-04', 'is_recurring' => true],
            ['name' => 'Labor Day', 'date' => '2026-09-07', 'is_recurring' => false],
            ['name' => 'Thanksgiving Day', 'date' => '2026-11-26', 'is_recurring' => false],
            ['name' => 'Christmas Day', 'date' => '2026-12-25', 'is_recurring' => true],
        ];

        foreach ($holidays as $holiday) {
            $existing = CompanyHoliday::where('tenant_id', $tenant->id)
                ->whereDate('date', $holiday['date'])
                ->first();

            if (! $existing) {
                CompanyHoliday::create([
                    'tenant_id' => $tenant->id,
                    'name' => $holiday['name'],
                    'date' => $holiday['date'],
                    'is_recurring' => $holiday['is_recurring'],
                ]);
            }
        }
    }
}
