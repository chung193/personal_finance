<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Domain\Contracts\TransactionServiceInterface;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\Wallet;
use App\Application\Services\WalletBalanceLedger;
use App\Presentation\Http\Requests\StoreTransactionRequest;
use App\Presentation\Http\Requests\StoreTransferRequest;
use App\Presentation\Http\Requests\UpdateTransactionRequest;
use App\Presentation\Http\Resources\TransactionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TransactionController extends BaseController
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
            return $this->errorResponse(
                'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.',
                422
            );
        }

        if (
            isset($filters['min_amount'], $filters['max_amount'])
            && (float) $filters['max_amount'] < (float) $filters['min_amount']
        ) {
            return $this->errorResponse(
                'Số tiền tối đa phải lớn hơn hoặc bằng số tiền tối thiểu.',
                422
            );
        }

        $query = Transaction::query()->with(['event', 'wallet', 'relatedWallet', 'category']);

        if (isset($filters['from_date'])) {
            $query->whereDate('date', '>=', $filters['from_date']);
        }
        if (isset($filters['to_date'])) {
            $query->whereDate('date', '<=', $filters['to_date']);
        }
        if (isset($filters['wallet_id'])) {
            $query->where('wallet_id', $filters['wallet_id']);
        }
        if (isset($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }
        if (isset($filters['event_id'])) {
            $query->where('event_id', $filters['event_id']);
        }
        if (isset($filters['transaction_code']) && trim($filters['transaction_code']) !== '') {
            $query->where('transaction_code', 'like', '%'.addcslashes(strtoupper(trim($filters['transaction_code'])), '%_\\').'%');
        }
        if (isset($filters['min_amount'])) {
            $query->where('amount', '>=', $filters['min_amount']);
        }
        if (isset($filters['max_amount'])) {
            $query->where('amount', '<=', $filters['max_amount']);
        }
        if (isset($filters['note']) && trim($filters['note']) !== '') {
            $query->where('note', 'like', '%'.addcslashes(trim($filters['note']), '%_\\').'%');
        }
        if (isset($filters['type'])) {
            $query->whereHas('category', fn ($categoryQuery) => $categoryQuery->where('type', $filters['type']));
        }

        $transactions = $query
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get();

        return $this->successResponse([
            'transactions' => $transactions
                ->map(fn (Transaction $transaction) => (new TransactionResource($transaction))->resolve($request))
                ->all(),
            'total_amount' => (float) $transactions->sum(
                fn (Transaction $transaction) => (float) $transaction->amount
            ),
        ]);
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

        $driver = DB::connection()->getDriverName();
        $periodExpression = match ([$driver, $filters['period']]) {
            ['sqlite', 'day'] => "date(transactions.date)",
            ['sqlite', 'week'] => "date(transactions.date, '-' || ((cast(strftime('%w', transactions.date) as integer) + 6) % 7) || ' days')",
            ['sqlite', 'month'] => "strftime('%Y-%m-01', transactions.date)",
            ['mysql', 'day'] => 'DATE(transactions.date)',
            ['mysql', 'week'] => 'DATE_SUB(transactions.date, INTERVAL WEEKDAY(transactions.date) DAY)',
            ['mysql', 'month'] => "DATE_FORMAT(transactions.date, '%Y-%m-01')",
            ['pgsql', 'day'] => 'transactions.date::date',
            ['pgsql', 'week'] => "date_trunc('week', transactions.date)::date",
            ['pgsql', 'month'] => "date_trunc('month', transactions.date)::date",
            default => abort(500, 'Database driver not supported for category trends.'),
        };

        $rows = Transaction::query()
            ->where('transactions.user_id', $userId)
            ->whereBetween('transactions.date', [$filters['from_date'], $filters['to_date']])
            ->whereIn('transactions.category_id', $filters['category_ids'])
            ->where(function ($query) {
                $query->whereNull('transactions.transaction_subtype')
                    ->orWhere('transactions.transaction_subtype', '!=', Transaction::SUBTYPE_TRANSFER);
            })
            ->where(fn ($query) => $query->whereNull('transactions.status')->orWhere('transactions.status', Transaction::STATUS_COMPLETED))
            ->selectRaw("{$periodExpression} as period, transactions.category_id, SUM(transactions.amount) as amount")
            ->groupByRaw("{$periodExpression}, transactions.category_id")
            ->orderBy('period')
            ->get()
            ->map(fn ($row) => [
                'period' => (string) $row->period,
                'category_id' => (int) $row->category_id,
                'amount' => (float) $row->amount,
            ]);

        $categories = Category::query()->whereIn('id', $filters['category_ids'])
            ->get(['id', 'name', 'icon'])
            ->map(fn (Category $category) => ['id' => $category->id, 'name' => $category->name, 'icon' => $category->icon]);

        return $this->successResponse(['categories' => $categories, 'rows' => $rows]);
    }

    public function updateLoanStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in([Transaction::STATUS_COMPLETED])],
        ]);

        $result = DB::transaction(function () use ($request, $id, $validated): array {
            $transaction = Transaction::query()
                ->where('user_id', $request->user()->getAuthIdentifier())
                ->with(['event', 'wallet', 'relatedWallet', 'category', 'user'])
                ->lockForUpdate()
                ->findOrFail($id);

            if (! $transaction->isLoanPrincipal()) {
                abort(422, 'Chỉ có thể hoàn thành giao dịch đi vay hoặc cho vay.');
            }

            $repaidAmount = (float) Transaction::query()
                ->where('loan_transaction_id', $transaction->id)
                ->sum('amount');
            $remainingAmount = round((float) $transaction->amount - $repaidAmount, 2);

            if ($remainingAmount <= 0) {
                $transaction->status = Transaction::STATUS_COMPLETED;
                $transaction->save();

                return [
                    'transaction' => $transaction->load(['event', 'wallet', 'relatedWallet', 'category', 'user']),
                    'repayment' => null,
                ];
            }

            [$categoryName, $categoryType, $notePrefix] = match ($transaction->loanManagementType()) {
                Transaction::LOAN_TYPE_BORROWING => ['Đi trả nợ', 'expense', 'Trả nợ'],
                Transaction::LOAN_TYPE_LENDING => ['Thu hồi cho vay', 'income', 'Thu hồi cho vay'],
                default => abort(422, 'Không xác định được loại khoản vay.'),
            };

            $category = Category::query()
                ->where('user_id', $transaction->user_id)
                ->where('name', $categoryName)
                ->where('type', $categoryType)
                ->orderBy('id')
                ->first();

            if (! $category) {
                abort(422, "Không tìm thấy danh mục {$categoryName} để tạo giao dịch hoàn trả.");
            }

            WalletBalanceLedger::lockWallets([$transaction->wallet_id]);
            $repaymentNote = sprintf('%s: %s', $notePrefix, (string) $transaction->note);
            $repayment = Transaction::query()->create([
                'user_id' => $transaction->user_id,
                'wallet_id' => $transaction->wallet_id,
                'category_id' => $category->id,
                'event_id' => $transaction->event_id,
                'loan_transaction_id' => $transaction->id,
                'transaction_subtype' => Transaction::SUBTYPE_LOAN_PAYMENT,
                'status' => Transaction::STATUS_COMPLETED,
                'date' => now()->toDateString(),
                'amount' => $remainingAmount,
                'note' => Str::limit($repaymentNote, 255, ''),
            ]);
            WalletBalanceLedger::apply([$repayment]);

            $transaction->status = Transaction::STATUS_COMPLETED;
            $transaction->save();

            return [
                'transaction' => $transaction->load(['event', 'wallet', 'relatedWallet', 'category', 'user']),
                'repayment' => $repayment->load(['event', 'wallet', 'relatedWallet', 'category', 'user']),
            ];
        });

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
        $data = $request->validated();
        $userId = (int) $request->user()->getAuthIdentifier();
        $amount = (float) $data['amount'];

        $transaction = DB::transaction(function () use ($data, $userId, $amount) {
            $fromWalletId = (int) $data['from_wallet_id'];
            $toWalletId = (int) $data['to_wallet_id'];
            $this->applyWalletDeltas(
                $userId,
                [$fromWalletId => -$amount, $toWalletId => $amount],
                $fromWalletId
            );

            $groupId = (string) Str::uuid();
            $sharedAttributes = [
                'user_id' => $userId,
                'note' => trim((string) ($data['note'] ?? '')) ?: 'Chuyển tiền',
                'date' => $data['date'],
                'amount' => $amount,
                'category_id' => null,
                'event_id' => null,
                'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
                'transfer_group_id' => $groupId,
            ];

            $outgoing = Transaction::query()->create($sharedAttributes + [
                'wallet_id' => $fromWalletId,
                'related_wallet_id' => $toWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            ]);

            $incoming = Transaction::query()->create($sharedAttributes + [
                'wallet_id' => $toWalletId,
                'related_wallet_id' => $fromWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            ]);
            WalletBalanceLedger::apply([$outgoing, $incoming]);

            return $outgoing->load(['event', 'wallet', 'relatedWallet', 'category', 'user']);
        });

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
        $data = $request->validated();
        $userId = (int) $request->user()->getAuthIdentifier();
        $amount = (float) $data['amount'];

        $transaction = DB::transaction(function () use ($data, $id, $userId, $amount) {
            $selectedTransaction = Transaction::query()
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->findOrFail($id);

            if (! $selectedTransaction->isTransfer() || ! $selectedTransaction->transfer_group_id) {
                abort(404, 'Transfer not found');
            }

            $transferRows = Transaction::query()
                ->where('user_id', $userId)
                ->where('transfer_group_id', $selectedTransaction->transfer_group_id)
                ->lockForUpdate()
                ->get();
            $outgoing = $transferRows->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_OUT);
            $incoming = $transferRows->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_IN);

            if ($transferRows->count() !== 2 || ! $outgoing || ! $incoming) {
                abort(409, 'Transfer pair is incomplete');
            }

            $fromWalletId = (int) $data['from_wallet_id'];
            $toWalletId = (int) $data['to_wallet_id'];
            $deltas = [
                $outgoing->wallet_id => (float) $outgoing->amount,
                $incoming->wallet_id => -((float) $incoming->amount),
            ];
            $deltas[$fromWalletId] = ($deltas[$fromWalletId] ?? 0) - $amount;
            $deltas[$toWalletId] = ($deltas[$toWalletId] ?? 0) + $amount;
            $this->applyWalletDeltas($userId, $deltas, $fromWalletId);

            $sharedAttributes = [
                'note' => trim((string) ($data['note'] ?? '')) ?: 'Chuyển tiền',
                'date' => $data['date'],
                'amount' => $amount,
                'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            ];

            WalletBalanceLedger::apply($transferRows, -1);
            $outgoing->fill($sharedAttributes + [
                'wallet_id' => $fromWalletId,
                'related_wallet_id' => $toWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            ])->save();
            $incoming->fill($sharedAttributes + [
                'wallet_id' => $toWalletId,
                'related_wallet_id' => $fromWalletId,
                'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            ])->save();
            WalletBalanceLedger::apply([$outgoing, $incoming]);

            return $outgoing->load(['event', 'wallet', 'relatedWallet', 'category', 'user']);
        });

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

            DB::transaction(function () use ($transaction) {
                $transferRows = Transaction::query()
                    ->where('user_id', $transaction->user_id)
                    ->where('transfer_group_id', $transaction->transfer_group_id)
                    ->lockForUpdate()
                    ->get();
                if (
                    $transferRows->count() !== 2 ||
                    ! $transferRows->contains('transfer_direction', Transaction::TRANSFER_DIRECTION_OUT) ||
                    ! $transferRows->contains('transfer_direction', Transaction::TRANSFER_DIRECTION_IN)
                ) {
                    abort(409, 'Transfer pair is incomplete');
                }

                $deltas = $this->getTransferReversalDeltas($transferRows);
                $this->applyWalletDeltas((int) $transaction->user_id, $deltas);
                WalletBalanceLedger::apply($transferRows, -1);
                Transaction::query()->whereIn('id', $transferRows->pluck('id'))->delete();
            });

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

        $deletedIds = DB::transaction(function () use ($validated) {
            $selectedRows = Transaction::query()->whereIn('id', $validated['ids'])->lockForUpdate()->get();
            $groupIds = $selectedRows
                ->filter(fn (Transaction $transaction) => $transaction->isTransfer() && $transaction->transfer_group_id)
                ->pluck('transfer_group_id')
                ->unique()
                ->values();
            $transferRows = $groupIds->isEmpty()
                ? collect()
                : Transaction::query()->whereIn('transfer_group_id', $groupIds)->lockForUpdate()->get();
            $rowsToDelete = $selectedRows->concat($transferRows)->unique('id')->values();
            $loanTransactionIds = $rowsToDelete
                ->pluck('loan_transaction_id')
                ->filter()
                ->unique()
                ->values();

            foreach ($rowsToDelete
                ->filter(fn (Transaction $transaction) => $transaction->isTransfer() && $transaction->transfer_group_id)
                ->groupBy('transfer_group_id') as $transferGroup
            ) {
                if (
                    $transferGroup->count() !== 2 ||
                    ! $transferGroup->contains('transfer_direction', Transaction::TRANSFER_DIRECTION_OUT) ||
                    ! $transferGroup->contains('transfer_direction', Transaction::TRANSFER_DIRECTION_IN)
                ) {
                    abort(409, 'Transfer pair is incomplete');
                }

                $this->applyWalletDeltas(
                    (int) $transferGroup->first()->user_id,
                    $this->getTransferReversalDeltas($transferGroup)
                );
            }

            $ids = $rowsToDelete->pluck('id');
            WalletBalanceLedger::lockWallets($rowsToDelete->pluck('wallet_id'));
            WalletBalanceLedger::apply($rowsToDelete, -1);
            Transaction::query()->whereIn('id', $ids)->delete();
            $this->refreshLoanCompletionStatuses($loanTransactionIds);

            return $ids;
        });

        return $this->successResponse([
            'message' => "Deleted {$deletedIds->count()} transactions successfully",
            'deleted_count' => $deletedIds->count(),
            'deleted_ids' => $deletedIds->all(),
        ]);
    }

    /**
     * Apply wallet amount changes while holding row locks.
     *
     * @param  array<int, float>  $deltas
     */
    private function applyWalletDeltas(int $userId, array $deltas, ?int $nonNegativeWalletId = null): void
    {
        $walletIds = array_map('intval', array_keys($deltas));
        $wallets = Wallet::query()->withoutGlobalScope('personal')
            ->where('archived', false)
            ->where('user_id', $userId)
            ->whereIn('id', $walletIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($wallets->count() !== count(array_unique($walletIds))) {
            abort(404, 'Wallet not found');
        }

        foreach ($wallets as $wallet) {
            $amount = round((float) $wallet->amount + (float) ($deltas[$wallet->id] ?? 0), 2);

            if ($wallet->id === $nonNegativeWalletId) {
                $currentBalance = round($amount + $this->getWalletActivityDelta($userId, (int) $wallet->id), 2);
                if ($currentBalance < 0) {
                    throw ValidationException::withMessages([
                        'amount' => 'Số dư ví nguồn không đủ để chuyển số tiền này.',
                    ]);
                }
            }

            $wallet->amount = $amount;
            $wallet->save();
        }
    }

    private function getWalletActivityDelta(int $userId, int $walletId): float
    {
        return (float) (DB::table('wallet_balance_summaries')
            ->where('user_id', $userId)
            ->where('wallet_id', $walletId)
            ->value('activity_net_amount') ?? 0);
    }

    /**
     * @param  iterable<int>  $loanTransactionIds
     */
    private function refreshLoanCompletionStatuses(iterable $loanTransactionIds): void
    {
        foreach ($loanTransactionIds as $loanTransactionId) {
            $loanTransaction = Transaction::query()->lockForUpdate()->find($loanTransactionId);
            if (! $loanTransaction || ! $loanTransaction->isLoanPrincipal()) {
                continue;
            }

            $repaidAmount = (float) $loanTransaction->loanRepayments()->sum('amount');
            $loanTransaction->status = $repaidAmount >= (float) $loanTransaction->amount - 0.01
                ? Transaction::STATUS_COMPLETED
                : Transaction::STATUS_PENDING;
            $loanTransaction->save();
        }
    }

    /**
     * @param  iterable<Transaction>  $transactions
     * @return array<int, float>
     */
    private function getTransferReversalDeltas(iterable $transactions): array
    {
        $deltas = [];

        foreach ($transactions as $transaction) {
            $walletId = (int) $transaction->wallet_id;
            $direction = $transaction->transfer_direction;
            $reversal = $direction === Transaction::TRANSFER_DIRECTION_OUT
                ? (float) $transaction->amount
                : -((float) $transaction->amount);
            $deltas[$walletId] = ($deltas[$walletId] ?? 0) + $reversal;
        }

        return $deltas;
    }
}
