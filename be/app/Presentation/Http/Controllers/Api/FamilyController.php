<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Application\Services\FamilyLedger;
use App\Application\Services\FamilyWallets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FamilyController extends BaseController
{
    public function index(Request $request)
    {
        $user = $request->user()->id;
        $families = DB::table('families')->join('family_members', 'families.id', '=', 'family_id')
            ->where('user_id', $user)->get(['families.*', 'joined_on']);
        foreach ($families as $family) {
            $family->owner = $family->owner_id === $user;
            if (! $family->owner) {
                unset($family->invite);
            }
        }

        return $this->successResponse($families);
    }

    public function store(Request $request)
    {
        $data = $request->validate(['name' => 'required|string|max:80']);
        DB::transaction(function () use ($data, $request) {
            $user = $request->user()->id;
            $id = DB::table('families')->insertGetId($data + ['owner_id' => $user, 'invite' => Str::random(32)]);
            DB::table('family_members')->insert(['joined_on' => now('Asia/Ho_Chi_Minh')->toDateString(), 'family_id' => $id, 'user_id' => $user]);
        });

        return $this->index($request);
    }

    public function join(Request $request)
    {
        $data = $request->validate(['invite' => 'required|string|size:32']);
        DB::transaction(function () use ($request, $data) {
            $family = DB::table('families')->whereNull('dissolved_at')->where($data)->lockForUpdate()->first();
            abort_unless($family, 422, 'Mã mời không hợp lệ hoặc đã dùng.');
            DB::table('family_members')->insertOrIgnore(['joined_on' => now('Asia/Ho_Chi_Minh')->toDateString(), 'family_id' => $family->id, 'user_id' => $request->user()->id]);
            DB::table('families')->where('id', $family->id)->update(['invite' => Str::random(32)]);
        });

        return $this->index($request);
    }

    public function wallets(Request $request)
    {
        return $this->successResponse(FamilyLedger::wallets($request->user()->id));
    }

    public function createWallet(Request $request, int $family)
    {
        $user = $request->user()->id;
        $data = $request->validate(['name' => 'required|string|max:80', 'amount' => 'required|integer|min:0|max:999999999999']);
        DB::transaction(function () use ($family, $user, $data) {
            FamilyWallets::lockGroup($family, $user, true);
            DB::table('wallets')->insert($data + ['family_id' => $family, 'user_id' => $user, 'wallet_type' => 'cash',
                'icon' => 'wallet.png', 'include_in_total' => 0, 'created_at' => now(), 'updated_at' => now()]);
        });

        return response()->noContent();
    }

    public function share(Request $request, int $family, int $wallet)
    {
        FamilyWallets::change($family, $request->user()->id, $wallet, $request->isMethod('put'));

        return response()->noContent();
    }

    public function dissolve(Request $request, int $family)
    {
        FamilyWallets::dissolve($family, $request->user()->id);

        return response()->noContent();
    }

    public function show(Request $request, int $family)
    {
        $user = $request->user()->id;
        $member = FamilyLedger::membership($user)->where('family_id', $family)->first();
        abort_unless($member, 404);
        $joined = $member->joined_on;
        $request->validate(['month' => 'required_without:year|date_format:Y-m', 'year' => 'required_without:month|date_format:Y']);
        $first = $request->filled('year') ? $request->year.'-01-01' : $request->month.'-01';
        $last = $request->filled('year') ? $request->year.'-12-31' : date('Y-m-t', strtotime($first));
        $members = DB::table('family_members')->join('users', 'users.id', '=', 'user_id')->where('family_id', $family)
            ->get(['users.name', 'users.id', 'joined_on']);
        $transactions = FamilyLedger::transactions($family, max($joined, $first), $last);
        $wallets = FamilyLedger::wallets($user, $family);
        // Entries from the retired manual ledger remain a separate archive.
        $entries = ! $member->legacy_member ? [] : DB::table('family_entries')->where('family_id', $family)
            ->whereBetween('date', [$first, $last])->orderByDesc('date')->get();

        return $this->successResponse(compact('members', 'transactions', 'wallets', 'entries'));
    }
}
