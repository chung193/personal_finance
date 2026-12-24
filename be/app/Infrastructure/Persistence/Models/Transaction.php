<?php

namespace App\Infrastructure\Persistence\Models;

use App\Application\Services\FamilyLedger;
use App\Infrastructure\Persistence\Models\Concerns\BelongsToAuthenticatedUser;
use App\Infrastructure\Persistence\Scopes\AuthenticatedUserScope;
use Carbon\Carbon;
use Database\Factories\TransactionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Transaction extends Model
{
    /** @use HasFactory<TransactionFactory> */
    use BelongsToAuthenticatedUser, HasFactory;

    protected $table = 'transactions';

    protected static function booted(): void
    {
        static::creating(function (Transaction $transaction) {
            if (! $transaction->transaction_code) {
                $date = $transaction->date
                    ? Carbon::parse((string) $transaction->date)->format('Ymd')
                    : now()->format('Ymd');

                do {
                    $code = 'GD-'.$date.'-'.Str::upper(Str::random(4));
                } while (self::withoutGlobalScopes()->where('transaction_code', $code)->exists());

                $transaction->transaction_code = $code;
            }
        });

        static::saving(function (Transaction $transaction) {
            if ($transaction->isDirty('wallet_id')) {
                $transaction->recorded_family_id = DB::table('wallets')
                    ->where('id', $transaction->wallet_id)->value('family_id');
            }
        });
    }

    protected $fillable = [
        'user_id',
        'transaction_code',
        'note',
        'date',
        'amount',
        'category_id',
        'event_id',
        'wallet_id',
        'related_wallet_id',
        'transaction_subtype',
        'transfer_group_id',
        'transfer_direction',
        'loan_transaction_id',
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
        'loan_transaction_id' => 'integer',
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

    public const TRANSFER_DIRECTION_OUT = 'out';

    public const TRANSFER_DIRECTION_IN = 'in';

    /**
     * Transaction statuses
     */
    public const STATUS_PENDING = 'pending';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_CANCELLED = 'cancelled';

    public const LOAN_TYPE_BORROWING = 'borrowing';

    public const LOAN_TYPE_BORROWING_REPAYMENT = 'borrowing_repayment';

    public const LOAN_TYPE_LENDING = 'lending';

    public const LOAN_TYPE_LENDING_REPAYMENT = 'lending_repayment';

    public static function loanManagementTypeForCategoryName(?string $categoryName): ?string
    {
        $categoryName = Str::of($categoryName ?? '')
            ->ascii()
            ->lower()
            ->squish()
            ->toString();

        return match ($categoryName) {
            'di vay' => self::LOAN_TYPE_BORROWING,
            'di tra no' => self::LOAN_TYPE_BORROWING_REPAYMENT,
            'cho vay' => self::LOAN_TYPE_LENDING,
            'thu hoi cho vay' => self::LOAN_TYPE_LENDING_REPAYMENT,
            default => null,
        };
    }

    public function loanManagementType(): ?string
    {
        return self::loanManagementTypeForCategoryName($this->category?->name);
    }

    public function isLoanPrincipal(): bool
    {
        return in_array($this->loanManagementType(), [
            self::LOAN_TYPE_BORROWING,
            self::LOAN_TYPE_LENDING,
        ], true);
    }

    /**
     * Return the amount of a loan that has not yet been repaid or collected.
     *
     * This is deliberately calculated from linked repayment transactions instead
     * of the status column, since status may be stale for transactions created
     * before loan tracking was introduced.
     */
    public function getRemainingLoanAmount(): float
    {
        if (! $this->isLoanPrincipal()) {
            return 0.0;
        }

        $repaidAmount = (float) $this->loanRepayments()->sum('amount');

        return max(0.0, round((float) $this->amount - $repaidAmount, 2));
    }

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
        return $this->belongsTo(Wallet::class)
            ->withoutGlobalScopes(['personal', AuthenticatedUserScope::class])
            ->where(fn ($q) => $q->where('wallets.user_id', auth()->id())
                ->orWhereIn('wallets.family_id', FamilyLedger::membership((int) auth()->id())->select('family_id')));
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function relatedWallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'related_wallet_id');
    }

    public function loanTransaction(): BelongsTo
    {
        return $this->belongsTo(self::class, 'loan_transaction_id');
    }

    public function loanRepayments(): HasMany
    {
        return $this->hasMany(self::class, 'loan_transaction_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
