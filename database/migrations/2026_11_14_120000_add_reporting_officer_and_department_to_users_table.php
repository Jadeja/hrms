<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->foreignId('manager_id')
                ->nullable()
                ->after('shift')
                ->constrained('users')
                ->nullOnDelete();
            $table->string('department')
                ->nullable()
                ->default('General')
                ->after('manager_id');
            $table->string('job_title')
                ->nullable()
                ->default('Team Member')
                ->after('department');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropForeign(['manager_id']);
            $table->dropColumn(['manager_id', 'department', 'job_title']);
        });
    }
};
