<?php

namespace App\Domain\ValueObjects;

class Money
{
    private int $amount; // Lưu theo đơn vị nhỏ nhất (ví dụ: xu / đồng) để tránh sai số thập phân
    private string $currency;

    public function __construct(int $amount, string $currency = 'VND')
    {
        if ($amount < 0) {
            throw new \InvalidArgumentException("Số tiền không được phép là số âm!");
        }

        $this->amount = $amount;
        $this->currency = $currency;
    }

    public function getAmount(): int
    {
        return $this->amount;
    }

    public function add(Money $other): self
    {
        if ($this->currency !== $other->currency) {
            throw new \InvalidArgumentException('Cannot add amounts with different currencies.');
        }
        return new self($this->amount + $other->amount, $this->currency);
    }
}
