<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionFormOptionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_wallet_and_event_option_endpoints_return_all_options(): void
    {
        $user = User::create([
            'name' => 'Transaction Owner',
            'email' => 'transaction-owner@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');

        Wallet::create([
            'name' => 'Main wallet',
            'icon' => 'wallet',
            'amount' => 100,
            'include_in_total' => true,
            'wallet_type' => 'cash',
            'user_id' => $user->id,
        ]);
        Event::create([
            'name' => 'Trip',
            'user_id' => $user->id,
        ]);

        $this->getJson('/api/v1/wallet/all')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Main wallet');

        $this->getJson('/api/v1/event/all')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Trip');
    }
}
