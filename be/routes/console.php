<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

if (config('services.fcm.enabled') && config('services.fcm.credentials')) {
    Schedule::command('finance:push-reminders')
        ->timezone('Asia/Ho_Chi_Minh')->hourly()->between('08:00', '20:00')->withoutOverlapping(60);
}

Schedule::command('wallet-balances:reconcile')
    ->timezone('Asia/Ho_Chi_Minh')->dailyAt('03:15')->withoutOverlapping(120);
