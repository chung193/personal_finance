<?php

namespace App\Infrastructure\Persistence\Models;

use App\Infrastructure\Persistence\Models\Concerns\BelongsToAuthenticatedUser;
use Database\Factories\EventFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    /** @use HasFactory<EventFactory> */
    use BelongsToAuthenticatedUser, HasFactory;

    protected $table = 'events';

    protected $fillable = ['user_id', 'name', 'description', 'start_date', 'end_date', 'is_completed'];

    protected $casts = ['is_completed' => 'boolean'];

    protected $attributes = ['is_completed' => false];

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }
}
