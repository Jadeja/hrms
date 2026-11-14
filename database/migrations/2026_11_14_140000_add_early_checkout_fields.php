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
        Schema::table('tenants', function (Blueprint $table): void {
            $table->boolean('early_checkout_enabled')->default(false)->after('timezone');
        });

        Schema::table('attendances', function (Blueprint $table): void {
            $table->boolean('is_early_checkout')->default(false)->after('status');
            $table->string('early_checkout_reason')->nullable()->after('is_early_checkout');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table): void {
            $table->dropColumn(['is_early_checkout', 'early_checkout_reason']);
        });

        Schema::table('tenants', function (Blueprint $table): void {
            $table->dropColumn('early_checkout_enabled');
        });
    }
};

