<?php

namespace App\Application\DTOs;

class WalletDTO
{
    public function __construct(
        public string $name,
        public string $icon,
        public string $amount,
        public string $include_in_total,
        public string $user_id
    ) {}

    public static function fromRequest(array $data): self
    {
        return new self(
            name: $data['name'],
            icon: $data['icon'],
            amount: $data['amount'],
            include_in_total: $data['include_in_total'],
            user_id: $data['user_id']
        );
    }
}
