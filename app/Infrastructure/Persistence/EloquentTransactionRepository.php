<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\TransactionEntity;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Infrastructure\Persistence\Models\TransactionModel;
use App\Domain\ValueObjects\Money;

class EloquentTransactionRepository implements TransactionRepositoryInterface
{
    public function save(TransactionEntity $transaction): TransactionEntity
    {
        // Dùng Laravel Eloquent để lưu vào MySQL
        $model = TransactionModel::create([
            'user_id' => $transaction->userId,
            'wallet_id' => $transaction->walletId,
            'amount' => $transaction->money->getAmount(),
            'description' => $transaction->description,
            'type' => $transaction->type,
        ]);

        return $transaction;
    }
}
