<?php

namespace App\Infrastructure\Persistence\Models;

use App\Enums\CategoryType;
use App\Infrastructure\Persistence\Models\Concerns\BelongsToAuthenticatedUser;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use BelongsToAuthenticatedUser, HasFactory;

    protected $table = 'categories';

    protected $fillable = ['user_id', 'name', 'icon', 'parent_id', 'type'];

    protected $casts = [
        'parent_id' => 'integer',
        'type' => 'string',
    ];

    protected function casts(): array
    {
        return [
            'type' => CategoryType::class,
        ];
    }

    public function scopeExpense($query)
    {
        return $query->where('type', CategoryType::EXPENSE);
    }

    public function scopeIncome($query)
    {
        return $query->where('type', CategoryType::INCOME);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
