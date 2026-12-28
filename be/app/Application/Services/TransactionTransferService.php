<?php

namespace App\Application\Services;

use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TransactionTransferService
{
    private const RELATIONS = ['event', 'wallet', 'relatedWallet', 'category', 'user'];

    public function storeTransfer(array $data, int $userId): Transaction
    {
        $amount = (float) $data['amount'];

        return DB::transaction(function () use ($data, $userId, $amount) {
            $fromWalletId = (int) $data['from_wallet_id'];
            $toWalletId = (int) $data['to_wallet_id'];
            $this->applyWalletDeltas(
                $userId,
                [$fromWalletId => -$amount, $toWalletId => $amount],
                $fromWalletId
            );

            $sharedAttributes = [
                'user_id' => $userId,
                'note' => trim((string) ($data['note'] ?? '')) ?: 'Chuyển tiền',
                'date' => $data['date'],
                'amount' => $amount,
                'category_id' => null,
                'event_id' => null,
                'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
                'transfer_group_id' => (string) Str::uuid(),
            ];

            $outgoing = Transaction::query()->create($sharedAttributes + [
                'wallet_id' => $fromWalletId,
                'related_wallet_id' => $toWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            ]);

            $incoming = Transaction::query()->create($sharedAttributes + [
                'wallet_id' => $toWalletId,
                'related_wallet_id' => $fromWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            ]);
            WalletBalanceLedger::apply([$outgoing, $incoming]);

            return $outgoing->load(self::RELATIONS);
        });
    }

    public function updateTransfer(int $id, array $data, int $userId): Transaction
    {
        $amount = (float) $data['amount'];

        return DB::transaction(function () use ($data, $id, $userId, $amount) {
            $selectedTransaction = Transaction::query()
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->findOrFail($id);

            if (! $selectedTransaction->isTransfer() || ! $selectedTransaction->transfer_group_id) {
                abort(404, 'Transfer not found');
            }

            $transferRows = Transaction::query()
                ->where('user_id', $userId)
                ->where('transfer_group_id', $selectedTransaction->transfer_group_id)
                ->lockForUpdate()
                ->get();
            $outgoing = $transferRows->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_OUT);
            $incoming = $transferRows->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_IN);

            $this->assertCompleteTransferGroup($transferRows, $outgoing, $incoming);

            $fromWalletId = (int) $data['from_wallet_id'];
            $toWalletId = (int) $data['to_wallet_id'];
            $deltas = [
                $outgoing->wallet_id => (float) $outgoing->amount,
                $incoming->wallet_id => -((float) $incoming->amount),
            ];
            $deltas[$fromWalletId] = ($deltas[$fromWalletId] ?? 0) - $amount;
            $deltas[$toWalletId] = ($deltas[$toWalletId] ?? 0) + $amount;
            $this->applyWalletDeltas($userId, $deltas, $fromWalletId);

            $sharedAttributes = [
                'note' => trim((string) ($data['note'] ?? '')) ?: 'Chuyển tiền',
                'date' => $data['date'],
                'amount' => $amount,
                'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            ];

            WalletBalanceLedger::apply($transferRows, -1);
            $outgoing->fill($sharedAttributes + [
                'wallet_id' => $fromWalletId,
                'related_wallet_id' => $toWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            ])->save();
            $incoming->fill($sharedAttributes + [
                'wallet_id' => $toWalletId,
                'related_wallet_id' => $fromWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            ])->save();
            WalletBalanceLedger::apply([$outgoing, $incoming]);

            return $outgoing->load(self::RELATIONS);
        });
    }

    public function deleteTransfer(Transaction $transaction): void
    {
        DB::transaction(function () use ($transaction): void {
            $transferRows = Transaction::query()
                ->where('user_id', $transaction->user_id)
                ->where('transfer_group_id', $transaction->transfer_group_id)
                ->lockForUpdate()
                ->get();
            $this->assertCompleteTransferGroup(
                $transferRows,
                $transferRows->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_OUT),
                $transferRows->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_IN),
            );

            $this->applyWalletDeltas(
                (int) $transaction->user_id,
                $this->getTransferReversalDeltas($transferRows)
            );
            WalletBalanceLedger::apply($transferRows, -1);
            Transaction::query()->whereIn('id', $transferRows->pluck('id'))->delete();
        });
    }

    /**
     * @param  array<int, float>  $deltas
     */
    public function applyWalletDeltas(int $userId, array $deltas, ?int $nonNegativeWalletId = null): void
    {
        $walletIds = array_map('intval', array_keys($deltas));
        $wallets = Wallet::query()->withoutGlobalScope('personal')
            ->where('archived', false)
            ->where('user_id', $userId)
            ->whereIn('id', $walletIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($wallets->count() !== count(array_unique($walletIds))) {
            abort(404, 'Wallet not found');
        }

        foreach ($wallets as $wallet) {
            $amount = round((float) $wallet->amount + (float) ($deltas[$wallet->id] ?? 0), 2);

            if ($wallet->id === $nonNegativeWalletId) {
                $currentBalance = round($amount + $this->getWalletActivityDelta($userId, (int) $wallet->id), 2);
                if ($currentBalance < 0) {
                    throw ValidationException::withMessages([
                        'amount' => 'Số dư ví nguồn không đủ để chuyển số tiền này.',
                    ]);
                }
            }

            $wallet->amount = $amount;
            $wallet->save();
        }
    }

    /**
     * @param  Collection<int, Transaction>  $transferRows
     */
    public function assertCompleteTransferGroup(Collection $transferRows, ?Transaction $outgoing, ?Transaction $incoming): void
    {
        if ($transferRows->count() !== 2 || ! $outgoing || ! $incoming) {
            abort(409, 'Transfer pair is incomplete');
        }
    }

    /**
     * @param  iterable<Transaction>  $transactions
     * @return array<int, float>
     */
    public function getTransferReversalDeltas(iterable $transactions): array
    {
        $deltas = [];

        foreach ($transactions as $transaction) {
            $walletId = (int) $transaction->wallet_id;
            $direction = $transaction->transfer_direction;
            $reversal = $direction === Transaction::TRANSFER_DIRECTION_OUT
                ? (float) $transaction->amount
                : -((float) $transaction->amount);
            $deltas[$walletId] = ($deltas[$walletId] ?? 0) + $reversal;
        }

        return $deltas;
    }

    private function getWalletActivityDelta(int $userId, int $walletId): float
    {
        return (float) (DB::table('wallet_balance_summaries')
            ->where('user_id', $userId)
            ->where('wallet_id', $walletId)
            ->value('activity_net_amount') ?? 0);
    }
}
