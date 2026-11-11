<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\CategoryEntity;
use Illuminate\Database\Eloquent\Collection;

interface CategoryRepositoryInterface extends QueryableRepositoryInterface
{
    /**
     * Return All Categories
     */
    public function getCategories(): Collection;

    public function getActiveCategories(): Collection;
    // public function getActiveCategories(): Collection;
    // public function getActiveCategories(): Collection;
    // public function getActiveCategories(): Collection;
    // public function getActiveCategories(): Collection;
    public function bulkDelete(array $ids): int;
}
