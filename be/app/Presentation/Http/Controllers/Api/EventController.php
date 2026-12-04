<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Requests\StoreEventRequest;
use App\Presentation\Http\Requests\UpdateEventRequest;
use App\Infrastructure\Persistence\Models\Event;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;
use App\Presentation\Http\Resources\EventResource;
use App\Domain\Contracts\Repositories\EventRepository;
use App\Domain\Contracts\EventServiceInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    /**
     * EventController constructor.
     */
    public function __construct(
        protected readonly EventServiceInterface $eventService
    ) {}

    /**
     * Display a listing of the events with filtering, sorting, and pagination.
     */
    public function index(): JsonResponse
    {
        $categories = $this->eventService->getFilteredEvents(request());

        return $this->successResponse(EventResource::collection($categories));
    }

    /**
     * Display all events.
     */
    public function all(): JsonResponse
    {
        $categories = $this->eventService->getAllEvents();

        return $this->successResponse(EventResource::collection($categories));
    }

    /**
     * Display the specified event.
     */
    public function show(int $id): JsonResponse
    {
        $event = $this->eventService->getEventById($id);

        return $this->successResponse(new EventResource($event));
    }

    /**
     * Store a newly created event in storage.
     */
    public function store(StoreEventRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()?->getAuthIdentifier() ?? $this->currentUserId();
        $data['is_completed'] ??= false;
        $event = $this->eventService->createEvent($data);

        return $this->createdResponse(new EventResource($event));
    }

    /**
     * Update the specified event in storage.
     */
    public function update(UpdateEventRequest $request, int $id): JsonResponse
    {
        $event = $this->eventService->updateEvent($id, $request->validated());

        return $this->successResponse(new EventResource($event));
    }

    /**
     * Remove the specified event from storage.
     */
    public function destroy(int $id): JsonResponse
    {
        $this->eventService->deleteEvent($id);

        return $this->noContentResponse();
    }

    /**
     * Display a listing of active events.
     */
    public function active(): JsonResponse
    {
        $categories = $this->eventService->getActiveEvents();

        return $this->successResponse(EventResource::collection($categories));
    }

    /**
     * Remove the specified Events from storage.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:events,id',
        ]);

        $count = $this->eventService->deleteEvents($validated['ids']);

        return $this->successResponse([
            'message' => "Deleted {$count} events successfully"
        ]);
    }


    // public function export()
    // {
    //     return Excel::download(new EventExport(), 'events.xlsx');
    // }
}
