<?php

namespace App\Domain\Contracts;

interface TelegramClientInterface
{
    public function useToken(?string $token): void;

    public function bot(): ?array;

    public function register(string $webhook, string $secret): void;

    public function unregister(): void;

    public function sendMessage(string $chatId, string $text): void;

    public function telegramPost(string $method, array $payload): bool;
}
