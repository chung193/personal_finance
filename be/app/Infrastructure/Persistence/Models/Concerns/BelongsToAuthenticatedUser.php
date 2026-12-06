<?php

namespace App\Infrastructure\Persistence\Models\Concerns;

use App\Infrastructure\Persistence\Scopes\AuthenticatedUserScope;
use Illuminate\Support\Facades\Auth;

trait BelongsToAuthenticatedUser
{
    protected static function bootBelongsToAuthenticatedUser(): void
    {
        static::addGlobalScope(new AuthenticatedUserScope());

        static::creating(function ($model): void {
            $userId = Auth::id();

            if ($userId !== null) {
                $model->user_id = $userId;
            }
        });
    }
}
