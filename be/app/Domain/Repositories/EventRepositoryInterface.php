<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\EventEntity;
use Illuminate\Database\Eloquent\Collection;

interface EventRepositoryInterface extends QueryableRepositoryInterface
{
    /**
     * Return All Events
     */
    public function getEvents(): Collection;

    public function getActiveEvents(): Collection;
    public function bulkDelete(array $ids): int;
}
