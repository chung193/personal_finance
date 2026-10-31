<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\EventEntity;
use App\Domain\Repositories\EventRepositoryInterface;
use App\Infrastructure\Persistence\Models\Event;
use App\Domain\ValueObjects\Email;

class EloquentEventRepository implements EventRepositoryInterface
{
    public function save(EventEntity $Event): EventEntity
    {
        $model = Event::create([
            'name' => $Event->name,
            'email' => $Event->email->getValue(),
            'password' => $Event->password,
        ]);

        return new EventEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }

    public function findByEmail(string $email): ?EventEntity
    {
        $model = Event::where('email', $email)->first();

        if (!$model) {
            return null;
        }

        return new EventEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }
}
