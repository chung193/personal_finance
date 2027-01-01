<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Enums\CategoryType;
use App\Infrastructure\Persistence\Models\Budget;
use App\Infrastructure\Persistence\Models\Subscription;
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

        $spentByCategory = Transaction::query()
            ->where('user_id', $userId)
            ->whereBetween('date', [$start, $end])
            ->where(fn ($q) => $q->whereNull('status')->orWhere('status', Transaction::STATUS_COMPLETED))
            ->groupBy('category_id')
            ->selectRaw('category_id, SUM(amount) AS spent')
            ->pluck('spent', 'category_id');

        $overBudget = Budget::query()
            ->with('category:id,name,type')
            ->where('user_id', $userId)
            ->where('month', $month)
            ->get()
            ->filter(fn (Budget $budget) => $budget->category?->type === CategoryType::EXPENSE)
            ->map(function (Budget $budget) use ($spentByCategory) {
                $spent = (float) $spentByCategory->get($budget->category_id, 0);
                $limit = (float) $budget->amount;

                return $spent > $limit ? [
                    'id' => 'budget-'.$budget->id,
                    'type' => 'budget',
                    'month' => $budget->month,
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
        $today = now('Asia/Ho_Chi_Minh')->startOfDay();
        $reminders = Subscription::dueReminders($today, $userId)
            ->map(fn ($row) => [
                'id' => 'subscription-'.$row->id.'-'.$row->due,
                'type' => $row->wallet_id ? 'credit_card' : 'subscription',
                'title' => ($row->due < $today->toDateString() ? 'Quá hạn · ' : 'Nhắc hạn · ').
                    ($row->wallet_id ? 'Trả thẻ tín dụng' : 'Gia hạn dịch vụ'),
                'message' => sprintf('%s%s · Hạn %s', $row->name, $row->amount ? ' · '.number_format($row->amount, 0, ',', '.').' đ' : '', date('d/m/Y', strtotime($row->due))),
            ])->values();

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
