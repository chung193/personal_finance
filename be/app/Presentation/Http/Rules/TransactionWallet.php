<?php

namespace App\Presentation\Http\Rules;

use App\Application\Services\FamilyLedger;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class TransactionWallet implements ValidationRule
{
    public function __construct(private int $user, private mixed $date) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($this->date) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/D', $this->date)) {
            return; // The request validates the date separately.
        }
        if (! FamilyLedger::availableWallets($this->user, $this->date)->where('id', $value)->exists()) {
            $fail('Ví không khả dụng vào ngày này.');
        }
    }
}
