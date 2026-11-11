<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\TransactionEntity;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Domain\ValueObjects\Email;

class EloquentTransactionRepository implements TransactionRepositoryInterface
{
    public function save(TransactionEntity $Transaction): TransactionEntity
    {
        $model = Transaction::create([
            'name' => $Transaction->name,
            'email' => $Transaction->email->getValue(),
            'password' => $Transaction->password,
        ]);

        return new TransactionEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }

    public function findByEmail(string $email): ?TransactionEntity
    {
        $model = Transaction::where('email', $email)->first();

        if (!$model) {
            return null;
        }

        return new TransactionEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }
}
