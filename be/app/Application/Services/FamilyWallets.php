<?php

namespace App\Application\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FamilyWallets
{
    public static function lockGroup(int $family, int $user, bool $ownerOnly = false): void
    {
        $group = DB::table('families')->whereNull('dissolved_at')->lockForUpdate()->find($family);
        abort_unless($group, 404);
        abort_unless($ownerOnly ? $group->owner_id === $user : FamilyLedger::membership($user)->where('family_id', $family)->exists(), 403);
    }

    public static function change(int $family, int $user, int $id, bool $share): void
    {
        DB::transaction(function () use ($family, $user, $id, $share) {
            self::lockGroup($family, $user);
            $wallet = DB::table('wallets')->where('user_id', $user)->where('archived', false)->lockForUpdate()->find($id);
            abort_unless($wallet, 404);
            if ($share) {
                abort_if($wallet->family_id !== null, 409, 'Ví đã được chia sẻ.');
                DB::table('wallets')->where('id', $id)->update(['family_id' => $family, 'updated_at' => now()]);
            } else {
                abort_unless($wallet->family_id === $family, 404);
                self::release($wallet);
            }
        }, 3);
    }

    public static function dissolve(int $family, int $user): void
    {
        DB::transaction(function () use ($family, $user) {
            self::lockGroup($family, $user, true);
            $wallets = DB::table('wallets')->where('family_id', $family)->orderBy('id')->lockForUpdate()->get();
            foreach ($wallets as $wallet) {
                self::release($wallet);
            }
            DB::table('family_members')->where('family_id', $family)->delete();
            DB::table('families')->where('id', $family)->update(['invite' => Str::random(32), 'dissolved_at' => now()]);
        }, 3);
    }

    private static function release(object $wallet): void
    {
        // Personal balances use the stored base plus the owner's transactions.
        // Settle other members' net activity once and keep each author's history
        // independent of the original wallet's future edits and deletion.
        $guestRows = DB::table('transactions')->where('wallet_id', $wallet->id)->where('user_id', '!=', $wallet->user_id)
            ->lockForUpdate()->get(['id', 'user_id', 'wallet_id', 'category_id', 'amount', 'transaction_subtype', 'transfer_direction']);
        $net = FamilyLedger::activity()->where('t.wallet_id', $wallet->id)->where('t.user_id', '!=', $wallet->user_id)
            ->selectRaw("COALESCE(SUM(CASE WHEN c.type = 'income' THEN t.amount ELSE -t.amount END),0) as delta")
            ->first()->delta;
        foreach ($guestRows->groupBy('user_id') as $author => $rows) {
            WalletBalanceLedger::apply($rows, -1);
            $archive = DB::table('wallets')->insertGetId([
                'user_id' => $author, 'archived' => true, 'name' => $wallet->name, 'icon' => $wallet->icon,
                'wallet_type' => 'cash', 'amount' => 0, 'include_in_total' => false, 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('transactions')->where('wallet_id', $wallet->id)->where('user_id', $author)->update(['wallet_id' => $archive]);
            WalletBalanceLedger::apply($rows->map(fn ($row) => array_merge((array) $row, ['wallet_id' => $archive])));
        }
        DB::table('wallets')->where('id', $wallet->id)->increment('amount', $net, ['family_id' => null, 'updated_at' => now()]);
    }
}
