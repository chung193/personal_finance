<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_update_persists_transaction_fields_sent_by_the_edit_form(): void
    {
        $user = User::create([
            'name' => 'Transaction Owner',
            'email' => 'transaction-owner@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
            'amount' => 1000,
        ]);
        $category = Category::create([
            'name' => 'Food',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        $updatedCategory = Category::create([
            'name' => 'Transport',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        $event = Event::create([
            'name' => 'Trip',
            'user_id' => $user->id,
        ]);
        $transaction = Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'amount' => 100,
            'date' => '2026-12-01',
            'note' => 'Old note',
        ]);

        $this->putJson("/api/v1/transaction/{$transaction->id}", [
            'wallet_id' => $wallet->id,
            'category_id' => $updatedCategory->id,
            'event_id' => $event->id,
            'amount' => 250,
            'date' => '2026-12-05',
            'note' => 'Updated note',
            'name' => 'Updated note',
        ])
            ->assertOk()
            ->assertJsonPath('data.amount', 250)
            ->assertJsonPath('data.note', 'Updated note')
            ->assertJsonPath('data.category_id', $updatedCategory->id);

        $this->assertDatabaseHas('transactions', [
            'id' => $transaction->id,
            'wallet_id' => $wallet->id,
            'category_id' => $updatedCategory->id,
            'event_id' => $event->id,
            'amount' => 250,
            'date' => '2026-12-05',
            'note' => 'Updated note',
        ]);
    }
}
