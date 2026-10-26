<?php

namespace App\Infrastructure\Persistence\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    /** @use HasFactory<\Database\Factories\EventFactory> */
    use HasFactory;
    protected $table = 'events';
    protected $fillable = ['user_id', 'name', 'description', 'start_date', 'end_date', 'is_completed'];

    protected $casts = ['is_completed' => 'boolean'];

    protected $attributes = ['is_completed' => false];
}
