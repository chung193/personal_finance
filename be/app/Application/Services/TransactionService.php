<?php

namespace App\Application\Services;

use App\Application\DTOs\TransactionDTO;
use App\Domain\Entities\TransactionEntity;
use App\Domain\Repositories\TransactionRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use App\Domain\Contracts\TransactionServiceInterface;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;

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
        return $this->repository->all();
    }

    /**
     * Get filtered categories with pagination
     */
    public function getFilteredTransactions(?Request $request = null, int $perPage = 15): LengthAwarePaginator
    {
        $categories = $this->repository->paginateFiltered($perPage);
        // Load relationships từ items
        $categories->each(function ($transaction) {
            $transaction->load('parent');
        });
        return $categories;
    }

    /**
     * Get transaction by ID
     */
    public function getTransactionById(int $id): ?Model
    {
        try {
            return $this->repository->findOrFail($id);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Transaction not found');
        }
    }

    /**
     * Create transaction
     */
    public function createTransaction(array $data): Model
    {
        $data['parent_id'] = $data['parent_id'] ?: null;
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
            $this->repository->delete($id);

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
            $count = $this->transactionRepository->bulkDelete($ids);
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
}
