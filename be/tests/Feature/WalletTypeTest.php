<?php

namespace Tests\Feature;

use App\Enums\WalletType;
use App\Infrastructure\Persistence\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WalletTypeTest extends TestCase
{
    use RefreshDatabase;

    public function test_wallet_type_is_saved_and_returned(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-owner@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');

        $response = $this->postJson('/api/v1/wallet', [
            'name' => 'Daily wallet',
            'icon' => 'wallet.png',
            'amount' => 1000,
            'include_in_total' => true,
            'user_id' => $user->id,
            'wallet_type' => WalletType::BANK->value,
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.wallet_type', WalletType::BANK->value);

        $this->assertDatabaseHas('wallets', [
            'name' => 'Daily wallet',
            'wallet_type' => WalletType::BANK->value,
        ]);
    }

    public function test_wallet_type_must_be_in_the_enum(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-owner@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');

        $this->postJson('/api/v1/wallet', [
            'name' => 'Invalid wallet',
            'icon' => 'wallet.png',
            'amount' => 1000,
            'include_in_total' => true,
            'user_id' => $user->id,
            'wallet_type' => 'savings',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('wallets', 0);
    }
}
