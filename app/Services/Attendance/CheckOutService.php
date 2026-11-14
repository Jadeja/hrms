<?php

declare(strict_types=1);

namespace App\Services\Attendance;

use App\Exceptions\AttendanceException;
use App\Models\Attendance;
use App\Models\Tenant;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

final readonly class CheckOutService
{
    /**
     * @throws AttendanceException
     */
    public function execute(
        User $user,
        CarbonInterface $checkOutTime,
        bool $isEarlyCheckout = false,
        ?string $earlyCheckoutReason = null,
    ): Attendance {
        $date = $checkOutTime->toDateString();

        return DB::transaction(function () use ($user, $checkOutTime, $date, $isEarlyCheckout, $earlyCheckoutReason): Attendance {
            /** @var Attendance|null $record */
            $record = Attendance::where('user_id', $user->id)
                ->whereDate('date', $date)
                ->lockForUpdate()
                ->first();

            if ($record === null || $record->check_in_at === null) {
                throw new AttendanceException('You cannot check out without checking in first.');
            }

            if ($record->check_out_at !== null) {
                throw new AttendanceException('You have already checked out for today.');
            }

            if ($isEarlyCheckout) {
                /** @var Tenant|null $tenant */
                $tenant = Tenant::find($user->tenant_id);

                if (! ($tenant?->early_checkout_enabled ?? false)) {
                    throw new AttendanceException('3-hour early checkout is not enabled for your organization.');
                }

                $monthStart = $checkOutTime->copy()->startOfMonth()->toDateString();
                $monthEnd = $checkOutTime->copy()->endOfMonth()->toDateString();

                $alreadyUsedThisMonth = Attendance::where('user_id', $user->id)
                    ->where('id', '!=', $record->id)
                    ->whereBetween('date', [$monthStart, $monthEnd])
                    ->where('is_early_checkout', true)
                    ->lockForUpdate()
                    ->exists();

                if ($alreadyUsedThisMonth) {
                    throw new AttendanceException('You have already used your monthly 3-hour early checkout for this month.');
                }

                $record->update([
                    'check_out_at' => $checkOutTime,
                    'is_early_checkout' => true,
                    'early_checkout_reason' => $earlyCheckoutReason ?? 'Monthly 3-Hour Early Checkout',
                ]);

                return $record->fresh();
            }

            $record->update([
                'check_out_at' => $checkOutTime,
            ]);

            return $record->fresh();
        });
    }
}
