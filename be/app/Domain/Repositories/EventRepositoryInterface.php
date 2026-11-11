<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\EventEntity;

interface EventRepositoryInterface
{
    public function save(EventEntity $event): EventEntity;
    public function findByEmail(string $email): ?EventEntity;
}
