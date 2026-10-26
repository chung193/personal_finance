<?php

namespace App\Domain\Entities;

use App\Domain\ValueObjects\Money;

class TransactionEntity
{
    public function __construct(
        public readonly int $userId,
        public readonly int $walletId,
        public readonly Money $money,
        public readonly string $description,
        public readonly string $type // expense / income
    ) {}
}
