<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Application\Services\TransactionBulkDeleteService;
use App\Application\Services\TransactionLoanService;
use App\Application\Services\TransactionReportService;
use App\Application\Services\TransactionTransferService;
use App\Domain\Contracts\TransactionServiceInterface;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Presentation\Http\Requests\StoreTransactionRequest;
use App\Presentation\Http\Requests\StoreTransferRequest;
use App\Presentation\Http\Requests\UpdateTransactionRequest;
use App\Presentation\Http\Resources\TransactionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TransactionController extends BaseController
{
    public function __construct(
        protected readonly TransactionServiceInterface $transactionService,
        protected readonly TransactionReportService $reportService,
        protected readonly TransactionTransferService $transferService,
        protected readonly TransactionLoanService $loanService,
        protected readonly TransactionBulkDeleteService $bulkDeleteService,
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

    public function report(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'from_date' => ['nullable', 'date_format:Y-m-d'],
            'to_date' => ['nullable', 'date_format:Y-m-d'],
            'wallet_id' => ['nullable', 'integer', 'min:1'],
            'category_id' => ['nullable', 'integer', 'min:1'],
            'event_id' => ['nullable', 'integer', 'min:1'],
            'transaction_code' => ['nullable', 'string', 'max:20'],
            'min_amount' => ['nullable', 'numeric', 'min:0'],
            'max_amount' => ['nullable', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:255'],
            'type' => ['nullable', Rule::in(['income', 'expense'])],
        ]);

        if (
            isset($filters['from_date'], $filters['to_date'])
            && $filters['to_date'] < $filters['from_date']
        ) {
            return $this->errorResponse('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.', 422);
        }

        if (
            isset($filters['min_amount'], $filters['max_amount'])
            && (float) $filters['max_amount'] < (float) $filters['min_amount']
        ) {
            return $this->errorResponse('Số tiền tối đa phải lớn hơn hoặc bằng số tiền tối thiểu.', 422);
        }

        return $this->successResponse($this->reportService->report($filters, $request));
    }

    /** Aggregate expense history by category and calendar period for bill tracking. */
    public function categoryTrends(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->getAuthIdentifier();
        $filters = $request->validate([
            'from_date' => ['required', 'date_format:Y-m-d'],
            'to_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:from_date'],
            'period' => ['required', Rule::in(['day', 'week', 'month'])],
            'category_ids' => ['required', 'array', 'min:1', 'max:20'],
            'category_ids.*' => ['integer', 'distinct', Rule::exists('categories', 'id')->where(fn ($query) => $query->where('user_id', $userId)->where('type', 'expense'))],
        ]);

        return $this->successResponse($this->reportService->categoryTrends($filters, $userId));
    }

    public function updateLoanStatus(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status' => ['required', Rule::in([Transaction::STATUS_COMPLETED])],
        ]);

        $result = $this->loanService->complete(
            $id,
            (int) $request->user()->getAuthIdentifier()
        );

        return $this->successResponse([
            'transaction' => (new TransactionResource($result['transaction']))->resolve($request),
            'repayment' => $result['repayment']
                ? (new TransactionResource($result['repayment']))->resolve($request)
                : null,
        ]);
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
        $data = $request->validated();
        $data['user_id'] = $request->user()->getAuthIdentifier();
        $transaction = $this->transactionService->createTransaction($data);

        return $this->createdResponse(new TransactionResource($transaction));
    }

    public function storeTransfer(StoreTransferRequest $request): JsonResponse
    {
        $transaction = $this->transferService->storeTransfer(
            $request->validated(),
            (int) $request->user()->getAuthIdentifier()
        );

        return $this->createdResponse(new TransactionResource($transaction));
    }

    /**
     * Update the specified transaction in storage.
     */
    public function update(UpdateTransactionRequest $request, int $id): JsonResponse
    {
        $transaction = Transaction::query()->findOrFail($id);
        if ($transaction->isTransfer()) {
            return $this->errorResponse('Vui lòng cập nhật giao dịch qua chức năng chuyển tiền.', 422);
        }

        $transaction = $this->transactionService->updateTransaction($id, $request->validated());

        return $this->successResponse(new TransactionResource($transaction));
    }

    public function updateTransfer(StoreTransferRequest $request, int $id): JsonResponse
    {
        $transaction = $this->transferService->updateTransfer(
            $id,
            $request->validated(),
            (int) $request->user()->getAuthIdentifier()
        );

        return $this->successResponse(new TransactionResource($transaction));
    }

    /**
     * Remove the specified transaction from storage.
     */
    public function destroy(int $id): JsonResponse
    {
        $transaction = Transaction::query()->findOrFail($id);
        if ($transaction->isTransfer()) {
            if (! $transaction->transfer_group_id) {
                return $this->errorResponse('Giao dịch chuyển tiền bị thiếu thông tin liên kết.', 409);
            }

            $this->transferService->deleteTransfer($transaction);

            return $this->noContentResponse();
        }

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
            'ids.*' => 'integer|exists:transactions,id',
        ]);

        $deletedIds = $this->bulkDeleteService->delete($validated['ids']);

        return $this->successResponse([
            'message' => "Deleted {$deletedIds->count()} transactions successfully",
            'deleted_count' => $deletedIds->count(),
            'deleted_ids' => $deletedIds->all(),
        ]);
    }
}
