<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    private const TRIGGER = 'transactions_generate_code_before_insert';

    public function up(): void
    {
        DB::table('transactions')
            ->where(function ($query): void {
                $query->whereNull('transaction_code')->orWhere('transaction_code', '');
            })
            ->orderBy('id')
            ->get(['id', 'date'])
            ->each(function (object $transaction): void {
                $date = $transaction->date
                    ? date('Ymd', strtotime((string) $transaction->date))
                    : date('Ymd');

                do {
                    $code = 'GD-'.$date.'-'.Str::upper(Str::random(4));
                } while (DB::table('transactions')->where('transaction_code', $code)->exists());

                DB::table('transactions')
                    ->where('id', $transaction->id)
                    ->update(['transaction_code' => $code]);
            });

        // Safety net for writes that bypass Eloquent (raw queries, imports, stale deployments).
        if (DB::connection()->getDriverName() === 'mysql') {
            DB::unprepared('DROP TRIGGER IF EXISTS '.self::TRIGGER);
            DB::unprepared(
                'CREATE TRIGGER '.self::TRIGGER.' BEFORE INSERT ON transactions FOR EACH ROW '
                ."SET NEW.transaction_code = IF(NEW.transaction_code IS NULL OR NEW.transaction_code = '', "
                ."CONCAT('GD-', DATE_FORMAT(COALESCE(NEW.date, CURDATE()), '%Y%m%d'), '-', "
                ."UPPER(SUBSTRING(REPLACE(UUID(), '-', ''), 1, 8))), NEW.transaction_code)"
            );
        }
    }

    public function down(): void
    {
        if (DB::connection()->getDriverName() === 'mysql') {
            DB::unprepared('DROP TRIGGER IF EXISTS '.self::TRIGGER);
        }
    }
};
