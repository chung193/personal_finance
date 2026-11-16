<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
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
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
