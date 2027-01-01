<?php

namespace App\Providers;

use App\Application\Services\CategoryService;
use App\Application\Services\EventService;
use App\Application\Services\LoginService;
use App\Application\Services\TelegramService;
use App\Application\Services\TelegramWebhookService;
use App\Application\Services\TransactionService;
use App\Application\Services\WalletService;
use App\Domain\Contracts\CategoryServiceInterface;
use App\Domain\Contracts\EventServiceInterface;
use App\Domain\Contracts\GoogleIdentityInterface;
use App\Domain\Contracts\LoginServiceInterface;
use App\Domain\Contracts\TelegramClientInterface;
use App\Domain\Contracts\TelegramServiceInterface;
use App\Domain\Contracts\TelegramWebhookServiceInterface;
use App\Domain\Contracts\TransactionServiceInterface;
use App\Domain\Contracts\WalletServiceInterface;
use App\Domain\Repositories\CategoryRepositoryInterface;
use App\Domain\Repositories\EventRepositoryInterface;
use App\Domain\Repositories\LoginRepositoryInterface;
use App\Domain\Repositories\TelegramRepositoryInterface;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Domain\Repositories\UserRepositoryInterface;
use App\Domain\Repositories\WalletRepositoryInterface;
use App\Infrastructure\Integrations\GoogleIdentity;
use App\Infrastructure\Integrations\TelegramClient;
use App\Infrastructure\Persistence\Repositories\EloquentCategoryRepository;
use App\Infrastructure\Persistence\Repositories\EloquentEventRepository;
use App\Infrastructure\Persistence\Repositories\EloquentLoginRepository;
use App\Infrastructure\Persistence\Repositories\EloquentTelegramRepository;
use App\Infrastructure\Persistence\Repositories\EloquentTransactionRepository;
use App\Infrastructure\Persistence\Repositories\EloquentUserRepository;
use App\Infrastructure\Persistence\Repositories\EloquentWalletRepository;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(GoogleIdentityInterface::class, GoogleIdentity::class);
        $this->app->bind(LoginRepositoryInterface::class, EloquentLoginRepository::class);
        $this->app->bind(LoginServiceInterface::class, LoginService::class);
        $this->app->bind(TelegramRepositoryInterface::class, EloquentTelegramRepository::class);
        $this->app->bind(TelegramClientInterface::class, TelegramClient::class);
        $this->app->bind(TelegramServiceInterface::class, TelegramService::class);
        $this->app->bind(TelegramWebhookServiceInterface::class, TelegramWebhookService::class);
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
            return rtrim((string) config('app.frontend_url'), '/').'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]);
        });
    }
}
