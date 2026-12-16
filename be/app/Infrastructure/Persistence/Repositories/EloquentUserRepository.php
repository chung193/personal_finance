<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\UserEntity;
use App\Domain\Repositories\UserRepositoryInterface;
use App\Domain\ValueObjects\Email;
use App\Infrastructure\Persistence\Models\User;

class EloquentUserRepository implements UserRepositoryInterface
{
    public function save(UserEntity $user): UserEntity
    {
        $model = User::create([
            'name' => $user->name,
            'email' => $user->email->getValue(),
            'password' => $user->password,
        ]);

        return new UserEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }

    public function findByEmail(string $email): ?UserEntity
    {
        $model = User::where('email', $email)->first();

        if (! $model) {
            return null;
        }

        return new UserEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }
}
