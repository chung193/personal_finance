<?php

namespace App\Domain\ValueObjects;

class Email
{
    private string $email;

    public function __construct(string $email)
    {
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new \InvalidArgumentException('Email không đúng định dạng!');
        }
        $this->email = $email;
    }

    public function getValue(): string
    {
        return $this->email;
    }
}
