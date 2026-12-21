<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('wallet_balance_summaries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('wallet_id')->constrained()->cascadeOnDelete();
            $table->decimal('activity_net_amount', 15, 2)->default(0);
            $table->decimal('transfer_net_amount', 15, 2)->default(0);
            $table->timestamps();
            $table->unique(['user_id', 'wallet_id'], 'wallet_balance_summaries_user_wallet_unique');
            $table->index('wallet_id', 'wallet_balance_summaries_wallet_index');
        });

        $summaries = DB::table('transactions')
            ->leftJoin('categories', 'categories.id', '=', 'transactions.category_id')
            ->groupBy('transactions.user_id', 'transactions.wallet_id')
            ->select('transactions.user_id', 'transactions.wallet_id')
            ->selectRaw("COALESCE(SUM(CASE WHEN (transactions.transaction_subtype IS NULL OR transactions.transaction_subtype != 'transfer') AND categories.type = 'income' THEN transactions.amount WHEN (transactions.transaction_subtype IS NULL OR transactions.transaction_subtype != 'transfer') AND categories.type = 'expense' THEN -transactions.amount ELSE 0 END), 0) as activity_net_amount")
            ->selectRaw("COALESCE(SUM(CASE WHEN transactions.transaction_subtype = 'transfer' AND transactions.transfer_direction = 'in' THEN transactions.amount WHEN transactions.transaction_subtype = 'transfer' AND transactions.transfer_direction = 'out' THEN -transactions.amount ELSE 0 END), 0) as transfer_net_amount")
            ->get();

        foreach ($summaries->chunk(500) as $chunk) {
            DB::table('wallet_balance_summaries')->insert($chunk->map(fn ($row) => [
                'user_id' => $row->user_id,
                'wallet_id' => $row->wallet_id,
                'activity_net_amount' => $row->activity_net_amount,
                'transfer_net_amount' => $row->transfer_net_amount,
                'created_at' => now(),
                'updated_at' => now(),
            ])->all());
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('wallet_balance_summaries');
    }
};
