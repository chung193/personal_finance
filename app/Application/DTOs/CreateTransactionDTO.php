<?php

namespace App\Application\DTOs;

class CreateTransactionDTO
{
    public function __construct(
        public int $userId,
        public int $walletId,
        public int $amount,
        public string $description,
        public string $type
    ) {}

    public static function fromRequest(array $data, int $userId): self
    {
        return new self(
            userId: $userId,
            walletId: $data['wallet_id'],
            amount: $data['amount'],
            description: $data['description'],
            type: $data['type']
        );
    }
}
