<?php

namespace App\Domain\Entities;

final readonly class LoginAccount
{
    public function __construct(
        public int $id,
        public string $name,
        public string $email,
        public string $type,
        private string $passwordHash,
        public bool $googleLinked,
    ) {}

    public function passwordHash(): string
    {
        return $this->passwordHash;
    }
}
