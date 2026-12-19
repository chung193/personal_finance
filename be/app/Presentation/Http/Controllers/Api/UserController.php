<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Enums\UserType;
use App\Infrastructure\Persistence\Models\Budget;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Scopes\AuthenticatedUserScope;
use App\Application\Services\WalletBalanceLedger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends BaseController
{
    private function ensureAdmin(Request $request): void
    {
        abort_unless($request->user()?->type === UserType::ADMIN, 403, 'Bạn không có quyền quản lý người dùng.');
    }

    public function index(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);

        $query = User::query()
            ->where('type', UserType::USER->value)
            ->when($request->filled('search'), function ($query) use ($request) {
                $term = trim((string) $request->input('search'));
                $query->where(fn ($users) => $users->where('name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%"));
            })
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'type', 'created_at']);

        return $this->successResponse($query);
    }

    public function store(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'type' => UserType::USER,
        ]);

        return $this->successResponse($user->only(['id', 'name', 'email', 'type']), 'Đã tạo tài khoản user.', 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->ensureAdmin($request);
        $user = User::query()->where('type', UserType::USER->value)->findOrFail($id);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'nullable', 'string', 'min:8'],
        ]);

        if (! empty($data['password'])) {
            $user->password = Hash::make($data['password']);
            $user->tokens()->delete();
        }
        unset($data['password']);
        $user->fill($data)->save();

        return $this->successResponse($user->only(['id', 'name', 'email', 'type']), 'Đã cập nhật tài khoản.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->ensureAdmin($request);
        $user = User::query()->where('type', UserType::USER->value)->findOrFail($id);
        DB::transaction(function () use ($user) {
            $transactions = $user->transactions()->withoutGlobalScope(AuthenticatedUserScope::class)->get();
            WalletBalanceLedger::lockWallets($transactions->pluck('wallet_id'));
            WalletBalanceLedger::apply($transactions, -1);
            $user->transactions()->withoutGlobalScope(AuthenticatedUserScope::class)->delete();
            Budget::withoutGlobalScope(AuthenticatedUserScope::class)->where('user_id', $user->id)->delete();
            Event::withoutGlobalScope(AuthenticatedUserScope::class)->where('user_id', $user->id)->delete();
            $user->wallets()->withoutGlobalScope(AuthenticatedUserScope::class)->delete();
            $user->categories()->withoutGlobalScope(AuthenticatedUserScope::class)->delete();
            $user->tokens()->delete();
            $user->delete();
        });

        return $this->successResponse(null, 'Đã xoá tài khoản user.');
    }
}
