<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('families', function (Blueprint $table) {
            $table->timestamp('dissolved_at')->nullable();
        });
        Schema::table('wallets', function (Blueprint $table) {
            $table->boolean('archived')->default(false);
        });
        Schema::table('transactions', function (Blueprint $table) {
            $table->unsignedBigInteger('recorded_family_id')->nullable()->index();
        });
        DB::table('wallets')->whereNotNull('family_id')->orderBy('id')->each(function ($wallet) {
            DB::table('transactions')->where('wallet_id', $wallet->id)
                ->update(['recorded_family_id' => $wallet->family_id]);
        });
    }

    public function down(): void
    {
        Schema::table('transactions', fn (Blueprint $table) => $table->dropColumn('recorded_family_id'));
        Schema::table('wallets', fn (Blueprint $table) => $table->dropColumn('archived'));
        Schema::table('families', fn (Blueprint $table) => $table->dropColumn('dissolved_at'));
    }
};
