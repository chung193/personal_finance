<?php

namespace App\Application\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class FamilyLedger
{
    public static function membership(int $user): Builder
    {
        return DB::table('family_members')->where('user_id', $user);
    }

    public static function availableWallets(int $user, string $date): Builder
    {
        return DB::table('wallets')->where('archived', false)->where(function ($query) use ($user, $date) {
            $query->where(fn ($own) => $own->whereNull('family_id')->where('user_id', $user))
                ->orWhereIn('family_id', self::membership($user)->where('joined_on', '<=', $date)->select('family_id'));
        });
    }

    public static function activity(bool $completedOnly = false): Builder
    {
        return DB::table('transactions as t')->join('categories as c', 'c.id', '=', 't.category_id')
            ->whereIn('c.type', ['income', 'expense'])
            ->where(fn ($q) => $q->whereNull('t.transaction_subtype')->orWhere('t.transaction_subtype', '!=', 'transfer'))
            ->when($completedOnly, fn ($q) => $q->where(fn ($status) => $status->whereNull('t.status')->orWhere('t.status', 'completed')));
    }

    public static function wallets(int $user, ?int $family = null)
    {
        $memberships = self::membership($user)->when($family, fn ($q) => $q->where('family_id', $family))->select('family_id');
        $wallets = DB::table('wallets as w')->join('families as f', 'w.family_id', '=', 'f.id')
            ->whereIn('w.family_id', $memberships)
            ->get(['w.id', 'w.name', 'w.icon', 'w.wallet_type', 'w.amount', 'w.family_id', 'w.user_id', 'f.name as family_name']);
        $net = self::activity()->whereIn('t.wallet_id', $wallets->pluck('id'))->groupBy('t.wallet_id')
            ->selectRaw("t.wallet_id, SUM(CASE WHEN c.type = 'income' THEN t.amount ELSE -t.amount END) as net")
            ->pluck('net', 'wallet_id');
        foreach ($wallets as $wallet) {
            $wallet->amount = (float) $wallet->amount + (float) ($net[$wallet->id] ?? 0);
        }

        return $wallets;
    }

    public static function transactions(int $family, string $from, string $to)
    {
        return self::activity(true)->join('family_members as m', 'm.user_id', '=', 't.user_id')
            ->join('wallets as w', 'w.id', '=', 't.wallet_id')
            ->where('m.family_id', $family)
            ->where(fn ($q) => $q->where('t.recorded_family_id', $family)
                ->orWhere(fn ($own) => $own->whereNull('t.recorded_family_id')->whereColumn('w.user_id', 't.user_id')))
            ->whereColumn('t.date', '>=', 'm.joined_on')
            ->whereBetween('t.date', [$from, $to])
            ->orderByDesc('t.date')->orderByDesc('t.id')
            ->get(['t.id', 't.user_id', 't.date', 't.amount', 't.note', 't.wallet_id', 't.category_id',
                'w.name as wallet_name', 't.recorded_family_id as family_id', 'c.name as category_name', 'c.type'])
            ->map(fn ($row) => [
                'id' => $row->id, 'user_id' => $row->user_id, 'date' => $row->date, 'amount' => (float) $row->amount,
                'note' => $row->note ?? '', 'wallet_id' => $row->wallet_id, 'category_id' => $row->category_id,
                'wallet' => ['id' => $row->wallet_id, 'name' => $row->wallet_name, 'shared' => $row->family_id !== null],
                'category' => ['id' => $row->category_id, 'name' => $row->category_name, 'type' => $row->type],
            ]);
    }
}
