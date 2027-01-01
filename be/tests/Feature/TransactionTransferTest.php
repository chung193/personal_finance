<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionTransferTest extends TestCase
{
    use RefreshDatabase;

    public function test_transfer_creates_linked_transactions_and_updates_wallet_balances(): void
    {
        [$user, $source, $destination] = $this->createWallets(1000, 250);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/transaction/transfer', [
            'from_wallet_id' => $source->id,
            'to_wallet_id' => $destination->id,
            'amount' => 300,
            'date' => '2026-12-04',
            'note' => 'Chuyển tiền tiết kiệm',
        ]);

        $response
            ->assertSuccessful()
            ->assertJsonPath('data.transaction_subtype', Transaction::SUBTYPE_TRANSFER)
            ->assertJsonPath('data.transfer_direction', Transaction::TRANSFER_DIRECTION_OUT)
            ->assertJsonPath('data.related_wallet.name', 'Wallet B');

        $this->assertDatabaseCount('transactions', 2);
        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $source->id,
            'related_wallet_id' => $destination->id,
            'category_id' => null,
            'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            'transfer_direction' => Transaction::TRANSFER_DIRECTION_OUT,
            'amount' => 300,
        ]);
        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $destination->id,
            'related_wallet_id' => $source->id,
            'category_id' => null,
            'transaction_subtype' => Transaction::SUBTYPE_TRANSFER,
            'transfer_direction' => Transaction::TRANSFER_DIRECTION_IN,
            'amount' => 300,
        ]);
        $this->assertSame(700.0, (float) $source->fresh()->amount);
        $this->assertSame(550.0, (float) $destination->fresh()->amount);

        $this->getJson('/api/v1/transaction/report?'.http_build_query([
            'from_date' => '2026-12-04',
            'to_date' => '2026-12-04',
        ]))
            ->assertOk()
            ->assertJsonCount(2, 'data.transactions')
            ->assertJsonPath('data.total_amount', 600);
    }

    public function test_transfer_rejects_insufficient_source_balance_without_partial_changes(): void
    {
        [$user, $source, $destination] = $this->createWallets(100, 250);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/transaction/transfer', [
                'from_wallet_id' => $source->id,
                'to_wallet_id' => $destination->id,
                'amount' => 300,
                'date' => '2026-12-04',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        $this->assertDatabaseCount('transactions', 0);
        $this->assertSame(100.0, (float) $source->fresh()->amount);
        $this->assertSame(250.0, (float) $destination->fresh()->amount);
    }

    public function test_transfer_uses_income_and_expense_transactions_to_check_current_balance(): void
    {
        [$user, $source, $destination] = $this->createWallets(1000, 0);
        $incomeCategory = Category::create([
            'name' => 'Income',
            'type' => 'income',
            'user_id' => $user->id,
        ]);
        $expenseCategory = Category::create([
            'name' => 'Expense',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);

        // Use the normal write path so the balance ledger includes both entries.
        $this->actingAs($user, 'sanctum')->postJson('/api/v1/transaction', [
            'name' => 'Income',
            'wallet_id' => $source->id,
            'category_id' => $incomeCategory->id,
            'amount' => 1000,
            'date' => '2026-12-01',
            'note' => 'Income',
        ])->assertSuccessful();
        $this->postJson('/api/v1/transaction', [
            'name' => 'Expense',
            'wallet_id' => $source->id,
            'category_id' => $expenseCategory->id,
            'amount' => 400,
            'date' => '2026-12-02',
            'note' => 'Expense',
        ])->assertSuccessful();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/transaction/transfer', [
                'from_wallet_id' => $source->id,
                'to_wallet_id' => $destination->id,
                'amount' => 1500,
                'date' => '2026-12-04',
            ])
            ->assertSuccessful();

        $this->assertSame(-500.0, (float) $source->fresh()->amount);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/transaction/transfer', [
                'from_wallet_id' => $source->id,
                'to_wallet_id' => $destination->id,
                'amount' => 101,
                'date' => '2026-12-05',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        $this->assertSame(-500.0, (float) $source->fresh()->amount);
        $this->assertDatabaseCount('transactions', 4);
    }

    public function test_transfer_cannot_use_another_users_wallet(): void
    {
        [$user, $source] = $this->createWallets(1000, 0);
        $otherUser = User::create([
            'name' => 'Other Owner',
            'email' => 'other-owner@example.com',
            'password' => 'password',
        ]);
        $foreignWallet = Wallet::create([
            'name' => 'Foreign wallet',
            'user_id' => $otherUser->id,
            'wallet_type' => 'cash',
            'amount' => 100,
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/transaction/transfer', [
                'from_wallet_id' => $source->id,
                'to_wallet_id' => $foreignWallet->id,
                'amount' => 100,
                'date' => '2026-12-04',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('to_wallet_id');

        $this->assertDatabaseCount('transactions', 0);
        $this->assertSame(1000.0, (float) $source->fresh()->amount);
        $this->assertSame(100.0, (float) $foreignWallet->fresh()->amount);
    }

    public function test_editing_and_deleting_one_transfer_leg_updates_both_legs_and_balances(): void
    {
        [$user, $source, $destination] = $this->createWallets(1000, 250);

        $transfer = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/transaction/transfer', [
                'from_wallet_id' => $source->id,
                'to_wallet_id' => $destination->id,
                'amount' => 300,
                'date' => '2026-12-04',
            ])
            ->assertSuccessful()
            ->json('data');

        $this->putJson("/api/v1/transaction/transfer/{$transfer['id']}", [
            'from_wallet_id' => $source->id,
            'to_wallet_id' => $destination->id,
            'amount' => 200,
            'date' => '2026-12-05',
        ])
            ->assertOk()
            ->assertJsonPath('data.amount', 200);

        $this->assertSame(800.0, (float) $source->fresh()->amount);
        $this->assertSame(450.0, (float) $destination->fresh()->amount);
        $this->assertDatabaseCount('transactions', 2);
        $this->assertDatabaseHas('transactions', [
            'transfer_group_id' => $transfer['transfer_group_id'],
            'amount' => 200,
            'date' => '2026-12-05',
        ]);

        $this->deleteJson('/api/v1/transaction/bulk', ['ids' => [$transfer['id']]])
            ->assertOk()
            ->assertJsonPath('data.deleted_count', 2);

        $this->assertDatabaseCount('transactions', 0);
        $this->assertSame(1000.0, (float) $source->fresh()->amount);
        $this->assertSame(250.0, (float) $destination->fresh()->amount);
    }

    /**
     * @return array{User, Wallet, Wallet}
     */
    private function createWallets(int $sourceAmount, int $destinationAmount): array
    {
        $user = User::create([
            'name' => 'Transfer Owner',
            'email' => 'transfer-owner@example.com',
            'password' => 'password',
        ]);
        $source = Wallet::create([
            'name' => 'Wallet A',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
            'amount' => $sourceAmount,
        ]);
        $destination = Wallet::create([
            'name' => 'Wallet B',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
            'amount' => $destinationAmount,
        ]);

        return [$user, $source, $destination];
    }
}
