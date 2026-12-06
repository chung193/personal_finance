<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Auth\Notifications\ResetPassword;


use App\Domain\Repositories\UserRepositoryInterface;
use App\Infrastructure\Persistence\Repositories\EloquentUserRepository;

use App\Domain\Contracts\CategoryServiceInterface;
use App\Application\Services\CategoryService;

use App\Domain\Repositories\CategoryRepositoryInterface;
use App\Infrastructure\Persistence\Repositories\EloquentCategoryRepository;

use App\Domain\Contracts\WalletServiceInterface;
use App\Application\Services\WalletService;

use App\Domain\Repositories\WalletRepositoryInterface;
use App\Infrastructure\Persistence\Repositories\EloquentWalletRepository;


use App\Domain\Contracts\EventServiceInterface;
use App\Application\Services\EventService;
use App\Domain\Repositories\EventRepositoryInterface;
use App\Infrastructure\Persistence\Repositories\EloquentEventRepository;

use App\Domain\Contracts\TransactionServiceInterface;
use App\Application\Services\TransactionService;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Infrastructure\Persistence\Repositories\EloquentTransactionRepository;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            UserRepositoryInterface::class,
            EloquentUserRepository::class
        );

        $this->app->bind(
            WalletServiceInterface::class,
            WalletService::class
        );

        $this->app->bind(
            WalletRepositoryInterface::class,
            EloquentWalletRepository::class
        );

        $this->app->bind(
            CategoryServiceInterface::class,
            CategoryService::class
        );

        $this->app->bind(
            CategoryRepositoryInterface::class,
            EloquentCategoryRepository::class
        );

        $this->app->bind(
            EventServiceInterface::class,
            EventService::class
        );

        $this->app->bind(
            EventRepositoryInterface::class,
            EloquentEventRepository::class
        );

        $this->app->bind(
            TransactionServiceInterface::class,
            TransactionService::class
        );

        $this->app->bind(
            TransactionRepositoryInterface::class,
            EloquentTransactionRepository::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function ($user, string $token): string {
            return rtrim((string) config('app.frontend_url'), '/') . '/reset-password?' . http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]);
        });
    }
}
