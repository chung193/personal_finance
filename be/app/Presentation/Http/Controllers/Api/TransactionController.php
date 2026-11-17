<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Controllers\Api\BaseController as Controller;
use App\Presentation\Http\Requests\StoreTransactionRequest;
use App\Presentation\Http\Requests\UpdateTransactionRequest;
use App\Application\Services\CreateTransactionService;
use App\Application\DTOs\CreateTransactionDTO;
use Illuminate\Http\JsonResponse;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Presentation\Http\Resources\TransactionResource;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Application\Services\TransactionService;
use App\Domain\Contracts\TransactionServiceInterface;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    /**
     * TransactionController constructor.
     */
    public function __construct(
        protected readonly TransactionServiceInterface $transactionService
    ) {}

    /**
     * Display a listing of the transactions with filtering, sorting, and pagination.
     */
    public function index(): JsonResponse
    {
        $categories = $this->transactionService->getFilteredTransactions(request());

        return $this->successResponse(TransactionResource::collection($categories));
    }

    /**
     * Display all transactions.
     */
    public function all(): JsonResponse
    {
        $categories = $this->transactionService->getAllTransactions();

        return $this->successResponse(TransactionResource::collection($categories));
    }

    /**
     * Display the specified transaction.
     */
    public function show(int $id): JsonResponse
    {
        $transaction = $this->transactionService->getTransactionById($id);

        return $this->successResponse(new TransactionResource($transaction));
    }

    /**
     * Store a newly created transaction in storage.
     */
    public function store(StoreTransactionRequest $request): JsonResponse
    {
        $transaction = $this->transactionService->createTransaction($request->validated());

        return $this->createdResponse(new TransactionResource($transaction));
    }

    /**
     * Update the specified transaction in storage.
     */
    public function update(UpdateTransactionRequest $request, int $id): JsonResponse
    {
        $transaction = $this->transactionService->updateTransaction($id, $request->validated());

        return $this->successResponse(new TransactionResource($transaction));
    }

    /**
     * Remove the specified transaction from storage.
     */
    public function destroy(int $id): JsonResponse
    {
        $this->transactionService->deleteTransaction($id);

        return $this->noContentResponse();
    }

    /**
     * Display a listing of active transactions.
     */
    public function active(): JsonResponse
    {
        $categories = $this->transactionService->getActiveTransactions();

        return $this->successResponse(TransactionResource::collection($categories));
    }

    /**
     * Remove the specified Users from storage.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:categories,id',
        ]);

        $count = $this->transactionService->deleteTransactions($validated['ids']);

        return $this->successResponse([
            'message' => "Deleted {$count} categories successfully"
        ]);
    }


    // public function export()
    // {
    //     return Excel::download(new TransactionExport(), 'categories.xlsx');
    // }
}
