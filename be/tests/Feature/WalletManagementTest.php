<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WalletManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_wallet_can_be_updated(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-update@example.com',
            'password' => 'password',
        ]);
        $wallet = Wallet::create([
            'name' => 'Old wallet',
            'icon' => 'wallet.png',
            'amount' => 100,
            'include_in_total' => true,
            'wallet_type' => 'cash',
            'user_id' => $user->id,
        ]);

        $this->putJson("/api/v1/wallet/{$wallet->id}", [
            'name' => 'Updated wallet',
            'icon' => 'bank.png',
            'amount' => 2500,
            'include_in_total' => false,
            'wallet_type' => 'bank',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated wallet')
            ->assertJsonPath('data.wallet_type', 'bank');

        $this->assertDatabaseHas('wallets', [
            'id' => $wallet->id,
            'name' => 'Updated wallet',
            'icon' => 'bank.png',
            'amount' => 2500,
            'include_in_total' => 0,
            'wallet_type' => 'bank',
        ]);
    }

    public function test_multiple_wallets_can_be_deleted(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-delete@example.com',
            'password' => 'password',
        ]);
        $wallets = collect(['First wallet', 'Second wallet', 'Keep wallet'])
            ->map(fn (string $name) => Wallet::create([
                'name' => $name,
                'icon' => 'wallet.png',
                'amount' => 100,
                'include_in_total' => true,
                'wallet_type' => 'cash',
                'user_id' => $user->id,
            ]));

        $this->deleteJson('/api/v1/wallet/bulk', [
            'ids' => $wallets->take(2)->pluck('id')->all(),
        ])
            ->assertOk()
            ->assertJsonPath('data.deleted_count', 2);

        $this->assertDatabaseCount('wallets', 1);
        $this->assertDatabaseHas('wallets', [
            'id' => $wallets->last()->id,
            'name' => 'Keep wallet',
        ]);
    }
}
