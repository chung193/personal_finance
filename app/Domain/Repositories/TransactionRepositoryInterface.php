<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\TransactionEntity;

interface TransactionRepositoryInterface
{
    public function findById(int $id): ?TransactionEntity;
    public function save(TransactionEntity $transaction): void;
}
