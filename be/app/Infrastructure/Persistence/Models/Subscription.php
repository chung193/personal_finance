<?php

namespace App\Infrastructure\Persistence\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Subscription extends Model
{
    public $timestamps = false;

    protected $fillable = ['user_id', 'name', 'amount', 'months', 'due', 'lead', 'anchor_day'];

    protected $casts = ['amount' => 'integer', 'lead' => 'integer'];

    public static function dueReminders(CarbonInterface $today, ?int $userId = null): Collection
    {
        return self::query()
            ->when($userId !== null, fn ($query) => $query->where('user_id', $userId))
            ->where('due', '<=', $today->copy()->addDays(365)->toDateString())
            ->orderBy('due')
            ->get()
            ->filter(fn (self $row) => $today->copy()->addDays($row->lead)->toDateString() >= $row->due);
    }
}
