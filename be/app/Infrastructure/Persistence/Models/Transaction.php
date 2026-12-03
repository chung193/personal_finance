<?php

namespace App\Infrastructure\Persistence\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    /** @use HasFactory<\Database\Factories\TransactionFactory> */
    use HasFactory;
    protected $table = 'transactions';

    protected $fillable = [
        'user_id',
        'note',
        'date',
        'amount',
        'category_id',
        'event_id',
        'wallet_id',
        'related_wallet_id',
        'transaction_subtype',
        'status',
        'metadata',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
        'amount' => 'float',
        'category_id' => 'integer',
        'event_id' => 'integer',
        'wallet_id' => 'integer',
        'related_wallet_id' => 'integer',
        'metadata' => 'array', // Cast JSON to array
    ];

    /**
     * Transaction subtypes
     */
    public const SUBTYPE_LOAN_PAYMENT = 'loan_payment';
    public const SUBTYPE_LOAN_DISBURSEMENT = 'loan_disbursement';
    public const SUBTYPE_CREDIT_CARD_CHARGE = 'credit_card_charge';
    public const SUBTYPE_CREDIT_CARD_PAYMENT = 'credit_card_payment';
    public const SUBTYPE_SAVINGS_INTEREST = 'savings_interest';
    public const SUBTYPE_SAVINGS_WITHDRAWAL = 'savings_withdrawal';
    public const SUBTYPE_TRANSFER = 'transfer';

    /**
     * Transaction statuses
     */
    public const STATUS_PENDING = 'pending';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    /**
     * Check if transaction is a loan-related transaction
     */
    public function isLoanTransaction(): bool
    {
        return in_array($this->transaction_subtype, [
            self::SUBTYPE_LOAN_PAYMENT,
            self::SUBTYPE_LOAN_DISBURSEMENT,
        ]);
    }

    /**
     * Check if transaction is credit card related
     */
    public function isCreditCardTransaction(): bool
    {
        return in_array($this->transaction_subtype, [
            self::SUBTYPE_CREDIT_CARD_CHARGE,
            self::SUBTYPE_CREDIT_CARD_PAYMENT,
        ]);
    }

    /**
     * Check if transaction is savings related
     */
    public function isSavingsTransaction(): bool
    {
        return in_array($this->transaction_subtype, [
            self::SUBTYPE_SAVINGS_INTEREST,
            self::SUBTYPE_SAVINGS_WITHDRAWAL,
        ]);
    }

    /**
     * Check if transaction is a transfer
     */
    public function isTransfer(): bool
    {
        return $this->transaction_subtype === self::SUBTYPE_TRANSFER;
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

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function relatedWallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'related_wallet_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
