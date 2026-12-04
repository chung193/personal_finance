<?php

namespace App\Application\Services;

use App\Application\DTOs\TransactionDTO;
use App\Domain\Entities\TransactionEntity;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use App\Domain\Contracts\TransactionServiceInterface;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

class TransactionService extends BaseService implements TransactionServiceInterface
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected TransactionRepositoryInterface $transactionRepository
    ) {
        $this->setRepository($transactionRepository);
    }

    /**
     * Get all categories
     */
    public function getTransactions(): Collection
    {
        return $this->repository->getFiltered();
    }

    /**
     * Get all categories
     */
    public function getAllTransactions(): Collection
    {
        $transactions = $this->repository->all();
        $transactions->loadMissing(['event', 'wallet', 'relatedWallet', 'category', 'user']);

        return $transactions;
    }

    /**
     * Get filtered categories with pagination
     */
    public function getFilteredTransactions(?Request $request = null, int $perPage = 15): LengthAwarePaginator
    {
        $transactions = $this->repository->paginateFiltered($perPage);
        // Load relationships từ items
        $transactions->each(function ($transaction) {
            $transaction->load(['event', 'wallet', 'relatedWallet', 'category', 'user']);
        });
        return $transactions;
    }

    /**
     * Get transaction by ID
     */
    public function getTransactionById(int $id): ?Model
    {
        try {
            $transaction = $this->repository->findOrFail($id);
            $transaction->loadMissing(['event', 'wallet', 'relatedWallet', 'category', 'user']);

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
        if (!array_key_exists('status', $data) && isset($data['category_id'])) {
            $categoryName = Category::query()->whereKey($data['category_id'])->value('name');
            $loanType = Transaction::loanManagementTypeForCategoryName($categoryName);
            $data['status'] = in_array($loanType, [
                Transaction::LOAN_TYPE_BORROWING,
                Transaction::LOAN_TYPE_LENDING,
            ], true)
                ? Transaction::STATUS_PENDING
                : Transaction::STATUS_COMPLETED;
        }

        return $this->repository->create($data);
    }

    /**
     * Update transaction
     */
    public function updateTransaction(int $id, array $data): Model
    {
        try {
            return $this->repository->update($id, $data);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Transaction not found');
        }
    }

    /**
     * Delete transaction
     */
    public function deleteTransaction(int $id): bool
    {
        try {
            DB::transaction(function () use ($id): void {
                $transaction = Transaction::query()->lockForUpdate()->findOrFail($id);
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
