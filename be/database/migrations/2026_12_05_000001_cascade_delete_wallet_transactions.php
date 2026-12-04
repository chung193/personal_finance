<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropForeign(['wallet_id']);
            $table->dropForeign(['related_wallet_id']);
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreign('wallet_id')
                ->references('id')
                ->on('wallets')
                ->cascadeOnDelete();
            $table->foreign('related_wallet_id')
                ->references('id')
                ->on('wallets')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropForeign(['wallet_id']);
            $table->dropForeign(['related_wallet_id']);
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreign('wallet_id')
                ->references('id')
                ->on('wallets')
                ->restrictOnDelete();
            $table->foreign('related_wallet_id')
                ->references('id')
                ->on('wallets')
                ->restrictOnDelete();
        });
    }
};
