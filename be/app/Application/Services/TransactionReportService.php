<?php

namespace App\Application\Services;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Presentation\Http\Resources\TransactionResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TransactionReportService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function report(array $filters, Request $request): array
    {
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

        return [
            'transactions' => $transactions
                ->map(fn (Transaction $transaction) => (new TransactionResource($transaction))->resolve($request))
                ->all(),
            'total_amount' => (float) $transactions->sum(
                fn (Transaction $transaction) => (float) $transaction->amount
            ),
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function categoryTrends(array $filters, int $userId): array
    {
        $driver = DB::connection()->getDriverName();
        $periodExpression = match ([$driver, $filters['period']]) {
            ['sqlite', 'day'] => 'date(transactions.date)',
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

        return ['categories' => $categories, 'rows' => $rows];
    }
}
