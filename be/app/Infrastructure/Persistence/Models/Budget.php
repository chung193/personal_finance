<?php

namespace App\Infrastructure\Persistence\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Infrastructure\Persistence\Models\Concerns\BelongsToAuthenticatedUser;

class Budget extends Model
{
    use BelongsToAuthenticatedUser;

    protected $fillable = [
        'user_id',
        'category_id',
        'month',
        'amount',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
