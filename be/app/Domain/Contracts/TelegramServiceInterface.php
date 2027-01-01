<?php

namespace App\Domain\Contracts;

interface TelegramServiceInterface
{
    public function settings(int $userId): array;

    public function saveSettings(int $userId, array $values): void;

    public function link(int $userId, ?string $token): array;

    public function disconnect(int $userId): void;
}
