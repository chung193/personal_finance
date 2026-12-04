<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignId('related_wallet_id')
                ->nullable()
                ->after('wallet_id')
                ->constrained('wallets')
                ->restrictOnDelete();
            $table->string('transaction_subtype')->nullable()->after('related_wallet_id');
            $table->uuid('transfer_group_id')->nullable()->index()->after('transaction_subtype');
            $table->string('transfer_direction', 3)->nullable()->after('transfer_group_id');
            $table->foreignId('category_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('related_wallet_id');
            $table->dropIndex(['transfer_group_id']);
            $table->dropColumn(['transaction_subtype', 'transfer_group_id', 'transfer_direction']);
            $table->foreignId('category_id')->nullable(false)->change();
        });
    }
};
