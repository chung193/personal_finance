<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\TransactionEntity;
use Illuminate\Database\Eloquent\Collection;

interface TransactionRepositoryInterface extends QueryableRepositoryInterface
{
    /**
     * Return All Transactions
     */
    public function getTransactions(): Collection;

    public function getActiveTransactions(): Collection;
    public function bulkDelete(array $ids): int;
}
