<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Infrastructure\Persistence\Models\Budget;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class BudgetController extends Controller
{
    public function categories(Request $request): JsonResponse
    {
        return $this->successResponse(
            Category::query()
                ->where('user_id', $request->user()->id)
                ->where('type', 'expense')
                ->orderBy('name')
                ->get(['id', 'name', 'type', 'icon', 'parent_id'])
        );
    }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
        ]);
        $month = $validated['month'] ?? now()->format('Y-m');

        return $this->successResponse($this->monthData($request->user(), $month));
    }

    public function replace(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => ['required', 'date_format:Y-m'],
            'items' => ['present', 'array'],
            'items.*.category_id' => [
                'required', 'integer', 'distinct',
                Rule::exists('categories', 'id')->where('user_id', $request->user()->id),
            ],
            'items.*.amount' => ['required', 'numeric', 'gt:0'],
        ]);
        /** @var User $user */
        $user = $request->user();
        $categoryIds = collect($validated['items'])->pluck('category_id')->map(fn ($id) => (int) $id);
        $ownedExpenseCategoryIds = Category::query()
            ->where('user_id', $user->id)
            ->where('type', 'expense')
            ->whereIn('id', $categoryIds)
            ->pluck('id')
            ->map(fn ($id) => (int) $id);

        if ($ownedExpenseCategoryIds->count() !== $categoryIds->count()) {
            return $this->errorResponse(
                'Chỉ có thể lập ngân sách cho danh mục chi tiêu của tài khoản hiện tại.',
                422
            );
        }

        DB::transaction(function () use ($validated, $user): void {
            Budget::query()
                ->where('user_id', $user->id)
                ->where('month', $validated['month'])
                ->delete();

            foreach ($validated['items'] as $item) {
                Budget::query()->create([
                    'user_id' => $user->id,
                    'category_id' => $item['category_id'],
                    'month' => $validated['month'],
                    'amount' => $item['amount'],
                ]);
            }
        });

        return $this->successResponse($this->monthData($user, $validated['month']));
    }

    public function copyPrevious(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => ['required', 'date_format:Y-m'],
        ]);
        /** @var User $user */
        $user = $request->user();
        $month = $validated['month'];
        $previousMonth = CarbonImmutable::parse($month . '-01')->subMonth()->format('Y-m');
        $previousBudgets = Budget::query()
            ->whereHas('category', fn ($query) => $query
                ->where('user_id', $user->id)
                ->where('type', 'expense'))
            ->where('user_id', $user->id)
            ->where('month', $previousMonth)
            ->get();

        if ($previousBudgets->isEmpty()) {
            return $this->errorResponse('Tháng trước chưa có ngân sách để sao chép.', 422);
        }

        DB::transaction(function () use ($month, $previousBudgets, $user): void {
            Budget::query()
                ->where('user_id', $user->id)
                ->where('month', $month)
                ->delete();

            foreach ($previousBudgets as $budget) {
                Budget::query()->create([
                    'user_id' => $user->id,
                    'category_id' => $budget->category_id,
                    'month' => $month,
                    'amount' => $budget->amount,
                ]);
            }
        });

        return $this->successResponse([
            ...$this->monthData($user, $month),
            'copied_from' => $previousMonth,
        ]);
    }

    public function destroyMonth(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => ['required', 'date_format:Y-m'],
        ]);

        $deletedCount = Budget::query()
            ->where('user_id', $request->user()->id)
            ->where('month', $validated['month'])
            ->delete();

        return $this->successResponse([
            'month' => $validated['month'],
            'deleted_count' => $deletedCount,
        ]);
    }

    private function monthData(User $user, string $month): array
    {
        $budgets = Budget::query()
            ->with('category')
            ->whereHas('category', fn ($query) => $query
                ->where('user_id', $user->id)
                ->where('type', 'expense'))
            ->where('user_id', $user->id)
            ->where('month', $month)
            ->orderBy('category_id')
            ->get();

        $monthStart = CarbonImmutable::parse($month . '-01')->startOfMonth()->toDateString();
        $monthEnd = CarbonImmutable::parse($month . '-01')->endOfMonth()->toDateString();
        $spentByCategory = Transaction::query()
            ->selectRaw('category_id, SUM(amount) as total')
            ->where('user_id', $user->id)
            ->whereIn('category_id', $budgets->pluck('category_id'))
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->whereHas('category', fn ($query) => $query->where('type', 'expense'))
            ->groupBy('category_id')
            ->pluck('total', 'category_id');

        $items = $budgets->map(function (Budget $budget) use ($spentByCategory): array {
            $spent = (float) ($spentByCategory[$budget->category_id] ?? 0);
            $amount = (float) $budget->amount;

            return [
                'id' => $budget->id,
                'category_id' => $budget->category_id,
                'amount' => $amount,
                'spent' => $spent,
                'remaining' => $amount - $spent,
                'category' => [
                    'id' => $budget->category->id,
                    'name' => $budget->category->name,
                    'type' => $budget->category->type,
                    'icon' => $budget->category->icon,
                    'parent_id' => $budget->category->parent_id,
                ],
            ];
        });

        return [
            'month' => $month,
            'budgets' => $items,
            'total_budget' => $items->sum('amount'),
            'total_spent' => $items->sum('spent'),
            'total_remaining' => $items->sum('remaining'),
        ];
    }
}
