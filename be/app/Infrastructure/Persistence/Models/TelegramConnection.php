<?php

namespace App\Infrastructure\Persistence\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TelegramConnection extends Model
{
    protected $hidden = ['bot_token', 'secret_hash', 'link_code', 'chat_id'];

    protected $fillable = [
        'user_id', 'chat_id', 'link_code', 'link_expires_at',
        'wallet_id', 'expense_category_id', 'income_category_id',
    ];

    protected function casts(): array
    {
        return ['link_expires_at' => 'datetime', 'bot_token' => 'encrypted'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
