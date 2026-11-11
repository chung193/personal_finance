<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\WalletEntity;
use App\Domain\Repositories\WalletRepositoryInterface;
use App\Infrastructure\Persistence\Models\Wallet;
use App\Domain\ValueObjects\Email;

class EloquentWalletRepository implements WalletRepositoryInterface
{
    public function save(WalletEntity $Wallet): WalletEntity
    {
        $model = Wallet::create([
            'name' => $Wallet->name,
            'email' => $Wallet->email->getValue(),
            'password' => $Wallet->password,
        ]);

        return new WalletEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }

    public function findByEmail(string $email): ?WalletEntity
    {
        $model = Wallet::where('email', $email)->first();

        if (!$model) {
            return null;
        }

        return new WalletEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }
}
