<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Infrastructure\Persistence\Models\Budget;
use App\Infrastructure\Persistence\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends BaseController
{
    public function summary(Request $request): JsonResponse
    {
        $userId = $request->user()->getAuthIdentifier();
        $month = now()->format('Y-m');
        $start = now()->startOfMonth()->toDateString();
        $end = now()->endOfMonth()->toDateString();

        $overBudget = Budget::query()
            ->with('category:id,name,type')
            ->where('user_id', $userId)
            ->where('month', $month)
            ->get()
            ->filter(fn (Budget $budget) => $budget->category?->type === 'expense')
            ->map(function (Budget $budget) use ($userId, $start, $end) {
                $spent = (float) Transaction::query()
                    ->where('user_id', $userId)
                    ->where('category_id', $budget->category_id)
                    ->whereBetween('date', [$start, $end])
                    ->where(function ($query) {
                        $query->whereNull('status')->orWhere('status', Transaction::STATUS_COMPLETED);
                    })
                    ->sum('amount');
                $limit = (float) $budget->amount;

                return $spent > $limit ? [
                    'id' => 'budget-' . $budget->id,
                    'type' => 'budget',
                    'title' => 'Vượt ngân sách',
                    'message' => sprintf('%s đã vượt ngân sách %s đ.', $budget->category?->name ?? 'Danh mục', number_format($spent - $limit, 0, ',', '.')),
                ] : null;
            })
            ->filter()
            ->values();

        $recentTransaction = Transaction::query()
            ->where('user_id', $userId)
            ->where(function ($query) {
                $query->whereNull('status')->orWhere('status', Transaction::STATUS_COMPLETED);
            })
            ->latest('created_at')
            ->first(['id', 'created_at']);
        $lastActivity = $recentTransaction?->created_at ?? $request->user()->created_at;
        $reminders = collect();

        if ($lastActivity && $lastActivity->lt(now()->subDay())) {
            $reminders->push([
                'id' => 'activity-reminder',
                'type' => 'reminder',
                'title' => 'Nhắc nhập giao dịch',
                'message' => 'Đã hơn 24 giờ từ lần gần nhất. Hãy cập nhật khoản thu hoặc chi của bạn.',
            ]);
        }

        return $this->successResponse([
            'notifications' => $overBudget->concat($reminders)->values(),
            'unread_count' => $overBudget->count() + $reminders->count(),
        ]);
    }
}
