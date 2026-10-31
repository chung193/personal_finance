<?php

namespace App\Application\DTOs;

class TransactionDTO
{
    public function __construct(
        public string $note,
        public string $date,
        public string $amount,
        public string $category_id,
        public string $wallet_id,
        public string $event_id,
        public string $user_id
    ) {}

    public static function fromRequest(array $data): self
    {
        return new self(
            note: $data['note'],
            date: $data['date'],
            amount: $data['amount'],
            category_id: $data['category_id'],
            wallet_id: $data['wallet_id'],
            event_id: $data['event_id'],
            user_id: $data['user_id']
        );
    }
}
