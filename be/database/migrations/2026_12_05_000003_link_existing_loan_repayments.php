<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignId('loan_transaction_id')
                ->nullable()
                ->after('transfer_direction')
                ->constrained('transactions')
                ->nullOnDelete();
        });

        $rows = DB::table('transactions')
            ->join('categories', 'transactions.category_id', '=', 'categories.id')
            ->whereIn('categories.name', ['Đi vay', 'Đi trả nợ', 'Cho vay', 'Thu hồi cho vay'])
            ->orderBy('transactions.date')
            ->orderBy('transactions.id')
            ->get([
                'transactions.id',
                'transactions.user_id',
                'transactions.wallet_id',
                'transactions.amount',
                'transactions.date',
                'categories.name AS category_name',
            ]);

        $principalCategoryTypes = [
            'Đi vay' => 'borrowing',
            'Cho vay' => 'lending',
        ];
        $repaymentCategoryTypes = [
            'Đi trả nợ' => 'borrowing',
            'Thu hồi cho vay' => 'lending',
        ];
        $principals = $rows
            ->filter(fn ($row) => isset($principalCategoryTypes[$row->category_name]))
            ->map(fn ($row) => (object) [
                'id' => (int) $row->id,
                'user_id' => (int) $row->user_id,
                'wallet_id' => (int) $row->wallet_id,
                'amount' => (float) $row->amount,
                'date' => $row->date,
                'type' => $principalCategoryTypes[$row->category_name],
                'matched' => false,
            ])
            ->values()
            ->all();
        $repayments = $rows
            ->filter(fn ($row) => isset($repaymentCategoryTypes[$row->category_name]))
            ->values();
        $repaidAmounts = [];

        foreach ($repayments as $repayment) {
            $candidates = array_values(array_filter(
                $principals,
                fn ($principal) => ! $principal->matched
                    && $principal->user_id === (int) $repayment->user_id
                    && $principal->type === $repaymentCategoryTypes[$repayment->category_name]
                    && abs($principal->amount - (float) $repayment->amount) < 0.01
            ));

            if ($candidates === []) {
                continue;
            }

            usort($candidates, function ($first, $second) use ($repayment) {
                $firstWalletMismatch = $first->wallet_id === (int) $repayment->wallet_id ? 0 : 1;
                $secondWalletMismatch = $second->wallet_id === (int) $repayment->wallet_id ? 0 : 1;
                $walletComparison = $firstWalletMismatch <=> $secondWalletMismatch;
                if ($walletComparison !== 0) {
                    return $walletComparison;
                }

                $repaymentTimestamp = strtotime($repayment->date);
                $firstDistance = abs(strtotime($first->date) - $repaymentTimestamp);
                $secondDistance = abs(strtotime($second->date) - $repaymentTimestamp);

                return ($firstDistance <=> $secondDistance) ?: ($first->id <=> $second->id);
            });

            $principal = $candidates[0];
            $principal->matched = true;
            DB::table('transactions')
                ->where('id', $repayment->id)
                ->update(['loan_transaction_id' => $principal->id]);
            $repaidAmounts[$principal->id] = ($repaidAmounts[$principal->id] ?? 0)
                + (float) $repayment->amount;
        }

        foreach ($principals as $principal) {
            if (($repaidAmounts[$principal->id] ?? 0) >= $principal->amount - 0.01) {
                DB::table('transactions')
                    ->where('id', $principal->id)
                    ->update(['status' => 'completed']);
            }
        }
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('loan_transaction_id');
        });
    }
};
