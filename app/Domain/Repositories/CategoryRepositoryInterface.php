<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\CategoryEntity;

interface CategoryRepositoryInterface
{
    public function save(CategoryEntity $category): CategoryEntity;
    public function findByName(string $name): ?CategoryEntity;
}
