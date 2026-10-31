<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\CategoryEntity;
use App\Domain\Repositories\CategoryRepositoryInterface;
use App\Infrastructure\Persistence\Models\Category;
use App\Domain\ValueObjects\Email;

class EloquentCategoryRepository implements CategoryRepositoryInterface
{
    public function save(CategoryEntity $Category): CategoryEntity
    {
        $model = Category::create([
            'name' => $Category->name,
            'email' => $Category->email->getValue(),
            'password' => $Category->password,
        ]);

        return new CategoryEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }

    public function findByEmail(string $email): ?CategoryEntity
    {
        $model = Category::where('email', $email)->first();

        if (!$model) {
            return null;
        }

        return new CategoryEntity(
            id: $model->id,
            name: $model->name,
            email: new Email($model->email),
            password: $model->password
        );
    }
}
