<?php

namespace App\Infrastructure\Persistence\Models;

use App\Enums\WalletType;
use App\Infrastructure\Persistence\Models\Concerns\BelongsToAuthenticatedUser;
use Database\Factories\WalletFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Wallet extends Model
{
    /** @use HasFactory<WalletFactory> */
    use BelongsToAuthenticatedUser, HasFactory;

    protected $table = 'wallets';

    protected static function booted(): void
    {
        static::addGlobalScope('personal', fn ($q) => $q->whereNull('wallets.family_id')->where('wallets.archived', false));
    }

    protected $fillable = ['user_id', 'name', 'icon', 'amount', 'include_in_total', 'wallet_type', 'credit_limit', 'metadata'];

    protected $casts = [
        'amount' => 'float',
        'credit_limit' => 'float',
        'include_in_total' => 'integer',
        'metadata' => 'array', // Cast JSON to array
    ];

    /**
     * Wallet types
     */
    public const TYPE_CASH = 'cash';

    public const TYPE_BANK = 'bank';

    public const TYPE_SAVINGS = 'savings';

    public const TYPE_CREDIT_CARD = 'credit_card';

    public const TYPE_LOAN = 'loan';

    /**
     * Get all available wallet types
     */
    public static function getTypes(): array
    {
        return array_map(
            static fn (WalletType $type): string => $type->value,
            WalletType::cases()
        );
    }

    /**
     * Check if this is a savings account
     */
    public function isSavings(): bool
    {
        return $this->wallet_type === self::TYPE_SAVINGS;
    }

    /**
     * Check if this is a credit card
     */
    public function isCreditCard(): bool
    {
        return $this->wallet_type === self::TYPE_CREDIT_CARD;
    }

    /**
     * Check if this is a loan
     */
    public function isLoan(): bool
    {
        return $this->wallet_type === self::TYPE_LOAN;
    }

    /**
     * Get metadata value by key
     */
    public function getMetadata(?string $key = null, $default = null)
    {
        $metadata = $this->metadata ?? [];

        if ($key === null) {
            return $metadata;
        }

        return $metadata[$key] ?? $default;
    }

    /**
     * Set metadata value
     */
    public function setMetadata(string $key, $value): self
    {
        $metadata = $this->metadata ?? [];
        $metadata[$key] = $value;
        $this->metadata = $metadata;

        return $this;
    }

    /**
     * Get available credit for credit cards
     */
    public function getAvailableCredit(): float
    {
        if (! $this->isCreditCard()) {
            return 0;
        }

        $creditLimit = (float) ($this->credit_limit ?? 0);
        $currentBalance = (float) $this->amount;

        return max(0, $creditLimit - $currentBalance);
    }

    /**
     * Get remaining loan balance
     */
    public function getRemainingLoanBalance(): float
    {
        if (! $this->isLoan()) {
            return 0;
        }

        return max(0, (float) $this->amount);
    }

    /**
     * Get loan progress percentage
     */
    public function getLoanProgress(): float
    {
        if (! $this->isLoan()) {
            return 0;
        }

        $originalAmount = (float) $this->getMetadata('original_amount', 0);
        if ($originalAmount <= 0) {
            return 0;
        }

        $remaining = (float) $this->amount;
        $paid = $originalAmount - $remaining;

        return round(($paid / $originalAmount) * 100, 1);
    }

    /**
     * Get accrued interest for savings accounts
     */
    public function getAccruedInterest(): float
    {
        if (! $this->isSavings()) {
            return 0;
        }

        $maturityDate = $this->getMetadata('maturity_date');
        if (! $maturityDate) {
            return 0;
        }

        $initialAmount = (float) $this->getMetadata('initial_amount', 0);
        $interestRate = (float) $this->getMetadata('interest_rate', 0);

        $daysElapsed = now()->diffInDays($this->created_at);
        $totalDays = now()->parse($maturityDate)->diffInDays($this->created_at);

        if ($totalDays <= 0) {
            return 0;
        }

        $totalInterest = ($initialAmount * $interestRate * $totalDays) / (100 * 365);

        return round($totalInterest, 2);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function loanPayments(): HasMany
    {
        return $this->hasMany(Transaction::class, 'related_wallet_id')
            ->where('transaction_subtype', Transaction::SUBTYPE_LOAN_PAYMENT)->orderByDesc('date');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function cardReminder(): HasOne
    {
        return $this->hasOne(Subscription::class);
    }
}
