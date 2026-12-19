<?php

namespace App\Application\Services;

use App\Infrastructure\Persistence\Models\Transaction;
use Illuminate\Support\Facades\DB;

/** Maintains per-wallet transaction totals used to serve balances in constant time. */
class WalletBalanceLedger
{
    /** @param iterable<Transaction|object|array<string, mixed>> $transactions */
    public static function apply(iterable $transactions, int $multiplier = 1): void
    {
        $records = collect($transactions)->values();
        if ($records->isEmpty()) {
            return;
        }

        $categoryIds = $records->map(fn ($record) => self::value($record, 'category_id'))
            ->filter()->unique()->values();
        $categoryTypes = $categoryIds->isEmpty()
            ? collect()
            : DB::table('categories')->whereIn('id', $categoryIds)->pluck('type', 'id');
        $deltas = [];

        foreach ($records as $record) {
            $userId = (int) self::value($record, 'user_id');
            $walletId = (int) self::value($record, 'wallet_id');
            $amount = (float) self::value($record, 'amount');
            $subtype = self::value($record, 'transaction_subtype');
            $direction = self::value($record, 'transfer_direction');
            $categoryId = self::value($record, 'category_id');
            $key = $userId.':'.$walletId;
            $deltas[$key] ??= ['user_id' => $userId, 'wallet_id' => $walletId, 'activity' => 0.0, 'transfer' => 0.0];

            if ($subtype === Transaction::SUBTYPE_TRANSFER) {
                $deltas[$key]['transfer'] += match ($direction) {
                    Transaction::TRANSFER_DIRECTION_IN => $amount * $multiplier,
                    Transaction::TRANSFER_DIRECTION_OUT => -$amount * $multiplier,
                    default => 0.0,
                };
                continue;
            }

            $deltas[$key]['activity'] += match ($categoryTypes->get($categoryId)) {
                'income' => $amount * $multiplier,
                'expense' => -$amount * $multiplier,
                default => 0.0,
            };
        }

        self::applyDeltas($deltas);
    }

    /** Lock wallet rows before changing transactions so reconciliation cannot race writes. */
    public static function lockWallets(iterable $walletIds): void
    {
        $ids = collect($walletIds)->map(fn ($id) => (int) $id)->filter()->unique()->sort()->values();
        if ($ids->isEmpty()) {
            return;
        }

        DB::table('wallets')->whereIn('id', $ids)->orderBy('id')->lockForUpdate()->get(['id']);
    }

    /** Replace one wallet's summary from its source transactions while holding its wallet lock. */
    public static function reconcileWallet(int $walletId): int
    {
        return DB::transaction(function () use ($walletId): int {
            $wallet = DB::table('wallets')->where('id', $walletId)->lockForUpdate()->first(['id']);
            if (! $wallet) {
                return 0;
            }

            $expected = DB::table('transactions')
                ->leftJoin('categories', 'categories.id', '=', 'transactions.category_id')
                ->where('transactions.wallet_id', $walletId)
                ->groupBy('transactions.user_id')
                ->select('transactions.user_id')
                ->selectRaw("COALESCE(SUM(CASE WHEN (transactions.transaction_subtype IS NULL OR transactions.transaction_subtype != 'transfer') AND categories.type = 'income' THEN transactions.amount WHEN (transactions.transaction_subtype IS NULL OR transactions.transaction_subtype != 'transfer') AND categories.type = 'expense' THEN -transactions.amount ELSE 0 END), 0) as activity_net_amount")
                ->selectRaw("COALESCE(SUM(CASE WHEN transactions.transaction_subtype = 'transfer' AND transactions.transfer_direction = 'in' THEN transactions.amount WHEN transactions.transaction_subtype = 'transfer' AND transactions.transfer_direction = 'out' THEN -transactions.amount ELSE 0 END), 0) as transfer_net_amount")
                ->get()
                ->keyBy('user_id');
            $existing = DB::table('wallet_balance_summaries')->where('wallet_id', $walletId)->lockForUpdate()->get();
            $userIds = $expected->keys()->merge($existing->pluck('user_id'))->unique();
            $changed = 0;

            foreach ($userIds as $userId) {
                $row = $expected->get($userId);
                DB::table('wallet_balance_summaries')->insertOrIgnore([
                    'user_id' => $userId,
                    'wallet_id' => $walletId,
                    'activity_net_amount' => 0,
                    'transfer_net_amount' => 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $summary = DB::table('wallet_balance_summaries')
                    ->where('user_id', $userId)->where('wallet_id', $walletId)->lockForUpdate()->first();
                DB::table('wallet_balance_summaries')->where('id', $summary->id)->update([
                    'activity_net_amount' => (float) ($row->activity_net_amount ?? 0),
                    'transfer_net_amount' => (float) ($row->transfer_net_amount ?? 0),
                    'updated_at' => now(),
                ]);
                $changed++;
            }

            return $changed;
        }, 3);
    }

    private static function applyDeltas(array $deltas): void
    {
        ksort($deltas);
        foreach ($deltas as $delta) {
            if (abs($delta['activity']) < 0.00001 && abs($delta['transfer']) < 0.00001) {
                continue;
            }

            DB::table('wallet_balance_summaries')->insertOrIgnore([
                'user_id' => $delta['user_id'],
                'wallet_id' => $delta['wallet_id'],
                'activity_net_amount' => 0,
                'transfer_net_amount' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $summary = DB::table('wallet_balance_summaries')
                ->where('user_id', $delta['user_id'])
                ->where('wallet_id', $delta['wallet_id'])
                ->lockForUpdate()
                ->first();

            DB::table('wallet_balance_summaries')->where('id', $summary->id)->update([
                'activity_net_amount' => DB::raw('activity_net_amount + '.number_format($delta['activity'], 2, '.', '')),
                'transfer_net_amount' => DB::raw('transfer_net_amount + '.number_format($delta['transfer'], 2, '.', '')),
                'updated_at' => now(),
            ]);
        }
    }

    private static function value(object|array $record, string $key): mixed
    {
        if ($record instanceof Transaction) {
            return $record->getAttribute($key);
        }

        return is_array($record) ? ($record[$key] ?? null) : ($record->{$key} ?? null);
    }
}
