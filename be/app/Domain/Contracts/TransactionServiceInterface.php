<?php

namespace App\Domain\Contracts;

use App\Domain\Contracts\BaseServiceInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

interface TransactionServiceInterface extends BaseServiceInterface
{
    public function getTransactions(): Collection;

    public function getAllTransactions(): Collection;

    public function getFilteredTransactions(?Request $request = null, int $perPage = 15): LengthAwarePaginator;

    public function getTransactionById(int $id): ?Model;

    public function createTransaction(array $data): Model;

    public function updateTransaction(int $id, array $data): Model;

    public function deleteTransaction(int $id): bool;

    public function deleteTransactions(array $ids): int;
    public function getActiveTransactions(): Collection;
}
