<?php

namespace App\Application\Services;

use App\Domain\Contracts\TransactionServiceInterface;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class TransactionService extends BaseService implements TransactionServiceInterface
{
    private const RELATIONS = ['event', 'wallet', 'relatedWallet', 'category', 'user'];

    public function __construct(
        protected TransactionRepositoryInterface $transactionRepository
    ) {
        $this->setRepository($transactionRepository);
    }

    /**
     * Get all transactions
     */
    public function getTransactions(): Collection
    {
        return $this->repository->getFiltered();
    }

    /**
     * Get all transactions
     */
    public function getAllTransactions(): Collection
    {
        $transactions = $this->repository->all();
        $transactions->loadMissing(self::RELATIONS);

        return $transactions;
    }

    /**
     * Get filtered categories with pagination
     */
    public function getFilteredTransactions(?Request $request = null, int $perPage = 15): LengthAwarePaginator
    {
        $transactions = $this->repository->paginateFiltered($perPage);
        $transactions->getCollection()->loadMissing(self::RELATIONS);

        return $transactions;
    }

    /**
     * Get transaction by ID
     */
    public function getTransactionById(int $id): ?Model
    {
        try {
            $transaction = $this->repository->findOrFail($id);
            $transaction->loadMissing(self::RELATIONS);

            return $transaction;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Transaction not found');
        }
    }

    /**
     * Create transaction
     */
    public function createTransaction(array $data): Model
    {
        if (! array_key_exists('status', $data) && isset($data['category_id'])) {
            $categoryName = Category::query()->whereKey($data['category_id'])->value('name');
            $loanType = Transaction::loanManagementTypeForCategoryName($categoryName);
            $data['status'] = in_array($loanType, [
                Transaction::LOAN_TYPE_BORROWING,
                Transaction::LOAN_TYPE_LENDING,
            ], true)
                ? Transaction::STATUS_PENDING
                : Transaction::STATUS_COMPLETED;
        }

        return DB::transaction(function () use ($data) {
            $this->lockWritableWallet($data);
            $transaction = $this->repository->create($data);
            WalletBalanceLedger::apply([$transaction]);

            return $transaction;
        }, 3);
    }

    /**
     * Update transaction
     */
    public function updateTransaction(int $id, array $data): Model
    {
        try {
            return DB::transaction(function () use ($id, $data) {
                $existing = Transaction::query()->lockForUpdate()->findOrFail($id);
                WalletBalanceLedger::lockWallets([$existing->wallet_id, $data['wallet_id']]);
                $this->lockWritableWallet($data);
                $updated = $this->repository->update($id, $data);
                WalletBalanceLedger::apply([$existing], -1);
                WalletBalanceLedger::apply([$updated]);

                return $updated;
            }, 3);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Transaction not found');
        }
    }

    private function lockWritableWallet(array $data): void
    {
        // Sharing may have ended since request validation.
        $wallet = FamilyLedger::availableWallets((int) auth()->id(), $data['date'])
            ->where('id', $data['wallet_id'])->lockForUpdate()->first();
        abort_unless($wallet, 422, 'Ví không còn khả dụng. Hãy chọn lại ví.');
    }

    /**
     * Delete transaction
     */
    public function deleteTransaction(int $id): bool
    {
        try {
            DB::transaction(function () use ($id): void {
                $transaction = Transaction::query()->lockForUpdate()->findOrFail($id);
                WalletBalanceLedger::lockWallets([$transaction->wallet_id]);
                WalletBalanceLedger::apply([$transaction], -1);
                $loanTransactionId = $transaction->loan_transaction_id;
                $transaction->delete();

                if ($loanTransactionId) {
                    $this->refreshLoanCompletionStatus((int) $loanTransactionId);
                }
            });

            return true;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Transaction not found');
        }
    }

    /**
     * Delete users
     */
    public function deleteTransactions(array $ids): int
    {
        try {
            $count = DB::transaction(function () use ($ids): int {
                $transactions = Transaction::query()->whereIn('id', $ids)->lockForUpdate()->get();
                WalletBalanceLedger::lockWallets($transactions->pluck('wallet_id'));
                WalletBalanceLedger::apply($transactions, -1);
                $loanTransactionIds = Transaction::query()
                    ->whereIn('id', $ids)
                    ->whereNotNull('loan_transaction_id')
                    ->lockForUpdate()
                    ->pluck('loan_transaction_id')
                    ->unique();

                $count = $this->transactionRepository->bulkDelete($ids);

                foreach ($loanTransactionIds as $loanTransactionId) {
                    $this->refreshLoanCompletionStatus((int) $loanTransactionId);
                }

                return $count;
            });
            if ($count === 0) {
                abort(404, 'categories not found');
            }

            return $count;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Transaction not found');
        }
    }

    /**
     * Get active categories
     */
    public function getActiveTransactions(): Collection
    {
        return $this->transactionRepository->getActiveTransactions();
    }

    private function refreshLoanCompletionStatus(int $loanTransactionId): void
    {
        $loanTransaction = Transaction::query()->lockForUpdate()->find($loanTransactionId);
        if (! $loanTransaction || ! $loanTransaction->isLoanPrincipal()) {
            return;
        }

        $repaidAmount = (float) $loanTransaction->loanRepayments()->sum('amount');
        $loanTransaction->status = $repaidAmount >= (float) $loanTransaction->amount - 0.01
            ? Transaction::STATUS_COMPLETED
            : Transaction::STATUS_PENDING;
        $loanTransaction->save();
    }
}
