<?php

namespace App\Application\Services;

use App\Domain\Contracts\WalletServiceInterface;
use App\Domain\Repositories\WalletRepositoryInterface;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WalletService extends BaseService implements WalletServiceInterface
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected WalletRepositoryInterface $walletRepository
    ) {
        $this->setRepository($walletRepository);
    }

    /**
     * Get all wallets
     */
    public function getWallets(): Collection
    {
        return $this->repository->getFiltered();
    }

    /**
     * Get all wallets
     */
    public function getAllWallets(): Collection
    {
        return $this->repository->all()->load('cardReminder');
    }

    /**
     * Update wallet
     */
    public function updateWallet(int $id, array $data): Model
    {
        try {
            return $this->saveWithReminder($id, $data);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Get filtered wallets with pagination
     */
    public function getFilteredWallets(?Request $request = null, int $perPage = 15): LengthAwarePaginator
    {
        $wallets = $this->repository->paginateFiltered($perPage);

        $wallets->getCollection()->load('cardReminder');

        return $wallets;
    }

    /**
     * Get wallet by ID
     */
    public function getWalletById(int $id): ?Model
    {
        try {
            return $this->repository->findOrFail($id);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Create wallet
     */
    public function createWallet(array $data): Model
    {
        return $this->saveWithReminder(null, $data);
    }

    private function saveWithReminder(?int $id, array $data): Wallet
    {
        return DB::transaction(function () use ($id, $data) {
            $changed = array_key_exists('card_reminder', $data);
            $schedule = $data['card_reminder'] ?? null;
            unset($data['card_reminder']);
            $wallet = $id === null
                ? $this->repository->create($data)
                : $this->repository->update($id, $data);

            if (! $wallet->isCreditCard() && $schedule !== null) {
                throw ValidationException::withMessages([
                    'card_reminder' => 'Chỉ thẻ tín dụng mới có lịch nhắc trả thẻ.',
                ]);
            }
            $existing = $wallet->cardReminder()->lockForUpdate()->first();
            if (! $wallet->isCreditCard() || ($changed && $schedule === null)) {
                $existing?->delete();
            } elseif ($changed) {
                $day = (int) substr($schedule['due'], -2);
                $wallet->cardReminder()->updateOrCreate([], [
                    'user_id' => $wallet->user_id,
                    'name' => $wallet->name,
                    'months' => 1,
                    'amount' => $schedule['amount'] ?? $existing?->amount ?? 0,
                    'due' => $schedule['due'],
                    'lead' => $schedule['lead'],
                    'anchor_day' => $existing?->due === $schedule['due'] ? $existing->anchor_day : $day,
                ]);
            } elseif ($existing) {
                $existing->update(['name' => $wallet->name]);
            }

            return $wallet->load('cardReminder');
        });
    }

    /**
     * Delete wallet
     */
    public function deleteWallet(int $id): bool
    {
        try {
            return DB::transaction(function () use ($id): bool {
                $this->repository->findOrFail($id);
                $loanTransactionIds = Transaction::query()
                    ->where('wallet_id', $id)
                    ->whereNotNull('loan_transaction_id')
                    ->lockForUpdate()
                    ->pluck('loan_transaction_id');
                $this->reverseLinkedTransferBalances([$id]);
                $this->repository->delete($id);
                $this->refreshLoanCompletionStatuses($loanTransactionIds);

                return true;
            });
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Delete wallets
     */
    public function deleteWallets(array $ids): int
    {
        try {
            $count = DB::transaction(function () use ($ids): int {
                $ids = array_values(array_unique(array_map('intval', $ids)));
                $loanTransactionIds = Transaction::query()
                    ->whereIn('wallet_id', $ids)
                    ->whereNotNull('loan_transaction_id')
                    ->lockForUpdate()
                    ->pluck('loan_transaction_id');
                $this->reverseLinkedTransferBalances($ids);

                $count = $this->walletRepository->bulkDelete($ids);
                $this->refreshLoanCompletionStatuses($loanTransactionIds);

                return $count;
            });
            if ($count === 0) {
                abort(404, 'wallets not found');
            }

            return $count;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Get active wallets
     */
    public function getActiveWallets(): Collection
    {
        return $this->walletRepository->getActiveWallets();
    }

    /**
     * Reverse transfer effects on wallets that survive the deletion.
     *
     * @param  array<int>  $walletIds
     */
    private function reverseLinkedTransferBalances(array $walletIds): void
    {
        $linkedTransactions = Transaction::query()
            ->whereIn('related_wallet_id', $walletIds)
            ->whereNotIn('wallet_id', $walletIds)
            ->where('transaction_subtype', Transaction::SUBTYPE_TRANSFER)
            ->lockForUpdate()
            ->get(['wallet_id', 'amount', 'transfer_direction']);

        $deltas = [];
        foreach ($linkedTransactions as $transaction) {
            $delta = match ($transaction->transfer_direction) {
                Transaction::TRANSFER_DIRECTION_OUT => (float) $transaction->amount,
                Transaction::TRANSFER_DIRECTION_IN => -((float) $transaction->amount),
                default => abort(409, 'Transfer direction is invalid'),
            };
            $deltas[$transaction->wallet_id] = ($deltas[$transaction->wallet_id] ?? 0) + $delta;
        }

        $wallets = Wallet::query()->withoutGlobalScope('personal')
            ->whereIn('id', array_keys($deltas))
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        foreach ($wallets as $wallet) {
            $wallet->amount = round((float) $wallet->amount + $deltas[$wallet->id], 2);
            $wallet->save();
        }
    }

    /**
     * @param  iterable<int>  $loanTransactionIds
     */
    private function refreshLoanCompletionStatuses(iterable $loanTransactionIds): void
    {
        foreach ($loanTransactionIds as $loanTransactionId) {
            $loanTransaction = Transaction::query()->lockForUpdate()->find($loanTransactionId);
            if (! $loanTransaction || ! $loanTransaction->isLoanPrincipal()) {
                continue;
            }

            $repaidAmount = (float) $loanTransaction->loanRepayments()->sum('amount');
            $loanTransaction->status = $repaidAmount >= (float) $loanTransaction->amount - 0.01
                ? Transaction::STATUS_COMPLETED
                : Transaction::STATUS_PENDING;
            $loanTransaction->save();
        }
    }
}
