<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\TelegramConnection;
use Illuminate\Support\Collection;

interface TelegramRepositoryInterface
{
    public function settings(int $userId): TelegramConnection;

    public function find(int $userId): ?TelegramConnection;

    public function save(TelegramConnection $connection, array $values): void;

    public function remove(TelegramConnection $connection): void;

    public function botTaken(string $botId, int $except): bool;

    public function personal(string $provided): ?TelegramConnection;

    public function byChat(?int $id, string $chatId): ?TelegramConnection;

    public function byCode(?int $id, string $code): ?TelegramConnection;

    public function chatTaken(string $chatId, int $userId): bool;

    public function claim(TelegramConnection $connection, string $chatId): bool;

    public function wallets(int $owner): Collection;

    public function options(int $owner, string $type): array;

    public function processed(array $receipt): bool;

    public function cancel(array $receipt): void;

    public function record(int $owner, array $receipt, array $draft): bool;
}
