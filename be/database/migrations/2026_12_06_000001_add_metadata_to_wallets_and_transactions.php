<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('wallets', function (Blueprint $table) {
            $table->json('metadata')->nullable()->after('credit_limit');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->json('metadata')->nullable()->after('loan_transaction_id');
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn('metadata');
        });

        Schema::table('wallets', function (Blueprint $table) {
            $table->dropColumn('metadata');
        });
    }
};
