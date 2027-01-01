<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Entities\LoginAccount;
use App\Domain\Repositories\LoginRepositoryInterface;
use App\Infrastructure\Persistence\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class EloquentLoginRepository implements LoginRepositoryInterface
{
    public function replacePassword(int $userId, string $passwordHash): void
    {
        $user = DB::transaction(function () use ($userId, $passwordHash) {
            $user = User::lockForUpdate()->findOrFail($userId);
            $user->forceFill(['password' => $passwordHash, 'remember_token' => Str::random(60)])->save();
            $user->tokens()->delete();

            return $user;
        });
        event(new PasswordReset($user));
    }

    private function account(User $user): LoginAccount
    {
        return new LoginAccount(
            $user->id, $user->name, $user->email, $user->type?->value ?? 'user',
            $user->password, filled($user->google_sub),
        );
    }

    public function byEmail(string $email, bool $lock = false): ?LoginAccount
    {
        $user = User::where('email', $email)->when($lock, fn ($query) => $query->lockForUpdate())->first();

        return $user ? $this->account($user) : null;
    }

    public function byGoogleSubject(string $subject): ?LoginAccount
    {
        $user = User::where('google_sub', $subject)->lockForUpdate()->first();

        return $user ? $this->account($user) : null;
    }

    public function linkGoogle(?int $userId, string $subject, array $attributes): LoginAccount
    {
        $user = $userId === null ? new User($attributes) : User::findOrFail($userId);
        $user->forceFill(['google_sub' => $subject, 'email_verified_at' => now()])->save();

        return $this->account($user);
    }

    public function issueSession(int $userId, string $platform): array
    {
        $user = User::findOrFail($userId);
        $token = $user->createToken($platform)->plainTextToken;
        $column = $platform.'_tour_at';
        $showTour = User::whereKey($user->id)->whereNull($column)->update([$column => now()]) === 1;

        return ['token' => $token, 'show_tour' => $showTour];
    }
}
