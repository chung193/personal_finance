<?php

namespace App\Domain\Contracts;

use App\Domain\Contracts\BaseServiceInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

interface EventServiceInterface extends BaseServiceInterface
{
    public function getEvents(): Collection;

    public function getAllEvents(): Collection;

    public function getFilteredEvents(?Request $request = null, int $perPage = 15): LengthAwarePaginator;

    public function getEventById(int $id): ?Model;

    public function createEvent(array $data): Model;

    public function updateEvent(int $id, array $data): Model;

    public function deleteEvent(int $id): bool;

    public function deleteEvents(array $ids): int;
    public function getActiveEvents(): Collection;
}
