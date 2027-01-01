<?php

namespace App\Domain\Entities;

final readonly class TelegramConnection
{
    public function __construct(
        public int $id,
        public int $user_id,
        public ?int $wallet_id,
        public ?int $expense_category_id,
        public ?int $income_category_id,
        public ?string $bot_id,
        public ?string $bot_username,
        public bool $connected,
        private ?string $token,
        private ?string $code,
    ) {}

    public function botToken(): ?string
    {
        return $this->token;
    }

    public function linkCode(): ?string
    {
        return $this->code;
    }
}
