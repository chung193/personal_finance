<?php

namespace App\Presentation\Http\Controllers\Api;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SubscriptionController extends BaseController
{
    private function mine(Request $request)
    {
        return DB::table('subscriptions')->where('user_id', $request->user()->id);
    }

    public function index(Request $request)
    {
        return $this->successResponse($this->mine($request)->orderBy('due')->get());
    }

    public function save(Request $request, ?int $id = null)
    {
        $card = $request->filled('wallet_id');
        $data = $request->validate([
            'wallet_id' => ['nullable', 'integer', 'min:1'],
            'name' => [$card ? 'nullable' : 'required', 'string', 'max:80'],
            'amount' => ['required', 'integer', $card ? 'min:0' : 'min:1', 'max:999999999999'],
            'due' => 'required|date_format:Y-m-d',
            'months' => $card ? 'required|integer|in:1' : 'required|integer|min:1|max:120',
            'lead' => 'required|integer|min:0|max:365',
        ]);
        if ($card) {
            $wallet = DB::table('wallets')->where('user_id', $request->user()->id)
                ->where('wallet_type', 'credit_card')->find($data['wallet_id']);
            abort_unless($wallet, 422, 'Hãy chọn thẻ tín dụng của bạn.');
            abort_if($this->mine($request)->where('wallet_id', $wallet->id)
                ->when($id, fn ($q) => $q->where('id', '!=', $id))->exists(), 422, 'Thẻ này đã có lịch nhắc.');
            $data['name'] = $wallet->name;
        }
        $data['anchor_day'] = CarbonImmutable::parse($data['due'])->day;
        if ($id === null) {
            DB::table('subscriptions')->insert($data + ['user_id' => $request->user()->id]);
        } else {
            $row = $this->mine($request)->find($id);
            abort_unless($row, 404);
            abort_if((int) $row->wallet_id !== (int) ($data['wallet_id'] ?? 0), 422, 'Không thể đổi loại lịch nhắc.');
            if ($row->due === $data['due']) {
                unset($data['anchor_day']);
            }
            $this->mine($request)->where('id', $id)->update($data);
        }

        return $this->index($request);
    }

    public function paid(Request $request, int $id)
    {
        $due = $request->validate(['due' => 'required|date_format:Y-m-d'])['due'];
        $row = $this->mine($request)->find($id);
        abort_unless($row, 404);
        $next = CarbonImmutable::parse($due)->startOfMonth()->addMonths($row->months);
        $changed = $this->mine($request)->where('id', $id)->where('due', $due)
            ->update(['due' => $next->day(min($row->anchor_day, $next->daysInMonth))->toDateString()]);
        abort_unless($changed, 409, 'Kỳ đã thay đổi. Hãy tải lại trang.');

        return $this->index($request);
    }

    public function destroy(Request $request, int $id)
    {
        abort_unless($this->mine($request)->where('id', $id)->delete(), 404);

        return $this->index($request);
    }
}
