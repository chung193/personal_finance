<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->string('transaction_code', 20)->nullable()->unique()->after('id');
        });

        DB::table('transactions')
            ->whereNull('transaction_code')
            ->orderBy('id')
            ->get(['id', 'date'])
            ->each(function (object $transaction): void {
                $date = date('Ymd', strtotime((string) $transaction->date));

                do {
                    $code = 'GD-'.$date.'-'.Str::upper(Str::random(4));
                } while (DB::table('transactions')->where('transaction_code', $code)->exists());

                DB::table('transactions')
                    ->where('id', $transaction->id)
                    ->update(['transaction_code' => $code]);
            });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropUnique(['transaction_code']);
            $table->dropColumn('transaction_code');
        });
    }
};
