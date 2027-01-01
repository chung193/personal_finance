<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class WalletManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_wallet_thumbnail_is_validated_and_saved(): void
    {
        $user = User::create(['name' => 'Owner', 'email' => 'thumbnail@example.com', 'password' => 'password']);
        $this->actingAs($user, 'sanctum');
        $payload = ['name' => 'Personal', 'wallet_type' => 'cash', 'amount' => 0, 'include_in_total' => true];
        foreach (['data:image/jpeg;base64,YWJj', 'data:image/svg+xml;base64,YWJj', str_repeat('a', 256)] as $icon) {
            $this->postJson('/api/v1/wallet', $payload + ['icon' => $icon])->assertUnprocessable()->assertJsonValidationErrors('icon');
        }
        $image = UploadedFile::fake()->image('wallet.jpg', 96, 96);
        $icon = 'data:image/jpeg;base64,'.base64_encode($image->get());
        $this->postJson('/api/v1/wallet', $payload + ['icon' => $icon])->assertSuccessful()->assertJsonPath('data.icon', $icon);
        $this->assertDatabaseHas('wallets', ['icon' => $icon, 'user_id' => $user->id]);
    }

    public function test_wallet_can_be_updated(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-update@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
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

    public function test_credit_card_limit_can_be_saved_and_returned(): void
    {
        $user = User::create([
            'name' => 'Card Owner',
            'email' => 'credit-card-limit@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create([
            'name' => 'Credit card',
            'icon' => 'credit_card.png',
            'amount' => 0,
            'include_in_total' => true,
            'wallet_type' => 'credit_card',
            'user_id' => $user->id,
        ]);

        $this->putJson("/api/v1/wallet/{$wallet->id}", [
            'wallet_type' => 'credit_card',
            'credit_limit' => 5000000,
        ])
            ->assertOk()
            ->assertJsonPath('data.credit_limit', 5000000);

        $this->assertDatabaseHas('wallets', [
            'id' => $wallet->id,
            'credit_limit' => 5000000,
        ]);
        $this->assertSame(5000000.0, $wallet->fresh()->getAvailableCredit());

        $this->putJson("/api/v1/wallet/{$wallet->id}", [
            'wallet_type' => 'credit_card',
            'credit_limit' => 0,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('credit_limit');
    }

    public function test_multiple_wallets_can_be_deleted(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-delete@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
        $wallets = collect(['First wallet', 'Second wallet', 'Keep wallet'])
            ->map(fn (string $name) => Wallet::create([
                'name' => $name,
                'icon' => 'wallet.png',
                'amount' => 100,
                'include_in_total' => true,
                'wallet_type' => 'cash',
                'user_id' => $user->id,
            ]));
        $keepWallet = $wallets->last();
        $keepWallet->amount = 130;
        $keepWallet->save();

        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallets[0]->id,
            'related_wallet_id' => $keepWallet->id,
            'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            'transfer_group_id' => '123e4567-e89b-12d3-a456-426614174001',
            'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            'date' => '2026-12-05',
            'amount' => 30,
        ]);
        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $keepWallet->id,
            'related_wallet_id' => $wallets[0]->id,
            'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            'transfer_group_id' => '123e4567-e89b-12d3-a456-426614174001',
            'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            'date' => '2026-12-05',
            'amount' => 30,
        ]);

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
        $this->assertDatabaseCount('transactions', 0);
        $this->assertSame(100.0, (float) $keepWallet->fresh()->amount);
    }

    public function test_deleting_wallet_cascades_its_transactions_and_linked_transfer_leg(): void
    {
        $user = User::create([
            'name' => 'Wallet Owner',
            'email' => 'wallet-transaction-delete@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create([
            'name' => 'Delete wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
            'amount' => 100,
        ]);
        $otherWallet = Wallet::create([
            'name' => 'Keep wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
            'amount' => 130,
        ]);

        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'date' => '2026-12-05',
            'amount' => 10,
            'note' => 'Wallet transaction',
        ]);
        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $otherWallet->id,
            'date' => '2026-12-05',
            'amount' => 20,
            'note' => 'Unrelated transaction',
        ]);
        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'related_wallet_id' => $otherWallet->id,
            'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            'transfer_group_id' => '123e4567-e89b-12d3-a456-426614174000',
            'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            'date' => '2026-12-05',
            'amount' => 30,
        ]);
        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $otherWallet->id,
            'related_wallet_id' => $wallet->id,
            'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            'transfer_group_id' => '123e4567-e89b-12d3-a456-426614174000',
            'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            'date' => '2026-12-05',
            'amount' => 30,
        ]);

        $this->deleteJson("/api/v1/wallet/{$wallet->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('wallets', ['id' => $wallet->id]);
        $this->assertDatabaseHas('wallets', ['id' => $otherWallet->id]);
        $this->assertDatabaseCount('transactions', 1);
        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $otherWallet->id,
            'note' => 'Unrelated transaction',
        ]);
        $this->assertDatabaseMissing('transactions', ['related_wallet_id' => $wallet->id]);
        $this->assertDatabaseMissing('transactions', ['wallet_id' => $wallet->id]);
        $this->assertSame(100.0, (float) $otherWallet->fresh()->amount);
    }
}
