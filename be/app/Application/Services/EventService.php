<?php

namespace App\Application\Services;

use App\Application\DTOs\EventDTO;
use App\Domain\Entities\EventEntity;
use App\Domain\Repositories\EventRepositoryInterface;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use App\Domain\Contracts\EventServiceInterface;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class EventService extends BaseService implements EventServiceInterface
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected EventRepositoryInterface $eventRepository
    ) {
        $this->setRepository($eventRepository);
    }

    /**
     * Get all events
     */
    public function getEvents(): Collection
    {
        return $this->repository->getFiltered();
    }

    /**
     * Get all events
     */
    public function getAllEvents(): Collection
    {
        $events = $this->repository->all();
        $events->loadCount('transactions');

        return $events;
    }

    /**
     * Get filtered events with pagination
     */
    public function getFilteredEvents(?Request $request = null, int $perPage = 15): LengthAwarePaginator
    {
        $events = $this->repository->paginateFiltered($perPage);
        // Load relationships từ items
        $events->each(function ($event) {
            $event->load('parent');
        });
        return $events;
    }

    /**
     * Get event by ID
     */
    public function getEventById(int $id): ?Model
    {
        try {
            return $this->repository->findOrFail($id);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Event not found');
        }
    }

    /**
     * Create event
     */
    public function createEvent(array $data): Model
    {
        return $this->repository->create($data);
    }

    /**
     * Update event
     */
    public function updateEvent(int $id, array $data): Model
    {
        try {
            return $this->repository->update($id, $data);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Event not found');
        }
    }

    /**
     * Delete event
     */
    public function deleteEvent(int $id): bool
    {
        try {
            $this->repository->delete($id);

            return true;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Event not found');
        }
    }


    /**
     * Delete users
     */

    public function deleteEvents(array $ids): int
    {
        try {
            $count = $this->eventRepository->bulkDelete($ids);
            if ($count === 0) {
                abort(404, 'events not found');
            }
            return $count;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Event not found');
        }
    }

    /**
     * Get active events
     */
    public function getActiveEvents(): Collection
    {
        return $this->eventRepository->getActiveEvents();
    }
}
