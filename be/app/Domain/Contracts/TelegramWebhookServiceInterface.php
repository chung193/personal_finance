<?php

namespace App\Domain\Contracts;

interface TelegramWebhookServiceInterface
{
    public function handle(string $provided, array $update): bool;
}
