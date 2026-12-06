<?php

namespace App\Infrastructure\Persistence\Scopes;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Support\Facades\Auth;

class AuthenticatedUserScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $userId = Auth::id();

        if ($userId !== null) {
            $builder->where($model->qualifyColumn('user_id'), $userId);
        } elseif (! app()->runningInConsole()) {
            // An accidentally unprotected HTTP route must not become an all-users query.
            $builder->whereRaw('1 = 0');
        }
    }
}
