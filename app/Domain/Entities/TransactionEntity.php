<?php

namespace App\Domain\Entities;

use App\Domain\ValueObjects\Email;

class TransactionEntity
{
    public function __construct(
        public readonly ?int $id,
        public readonly string $name,
        public readonly Email $email,
        public readonly string $password
    ) {}
}
