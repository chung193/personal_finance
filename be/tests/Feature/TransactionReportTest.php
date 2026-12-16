<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_report_filters_transactions_and_returns_the_matching_total(): void
    {
        $user = User::create([
            'name' => 'Report Owner',
            'email' => 'report-owner@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $otherWallet = Wallet::create([
            'name' => 'Other wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $category = Category::create([
            'name' => 'Food',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        $otherCategory = Category::create([
            'name' => 'Transport',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        $event = Event::create([
            'name' => 'Trip',
            'user_id' => $user->id,
        ]);
        $otherEvent = Event::create([
            'name' => 'Other event',
            'user_id' => $user->id,
        ]);

        $this->createTransaction($user, $wallet, $category, $event, '2026-12-01', 150);
        $this->createTransaction($user, $wallet, $category, $event, '2026-12-01', 250);
        $this->createTransaction($user, $otherWallet, $category, $event, '2026-12-01', 175);
        $this->createTransaction($user, $wallet, $otherCategory, $event, '2026-12-01', 175);
        $this->createTransaction($user, $wallet, $category, $otherEvent, '2026-12-01', 175);
        $this->createTransaction($user, $wallet, $category, $event, '2026-11-30', 175);

        $this->getJson('/api/v1/transaction/report?'.http_build_query([
            'from_date' => '2026-12-01',
            'to_date' => '2026-12-01',
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'event_id' => $event->id,
            'min_amount' => 100,
            'max_amount' => 200,
        ]))
            ->assertOk()
            ->assertJsonCount(1, 'data.transactions')
            ->assertJsonPath('data.total_amount', 150)
            ->assertJsonPath('data.transactions.0.wallet.name', 'Main wallet');
    }

    public function test_report_rejects_an_invalid_date_range(): void
    {
        $user = User::create(['name' => 'Report Owner', 'email' => 'range@example.com', 'password' => 'password']);
        $this->actingAs($user, 'sanctum');
        $this->getJson('/api/v1/transaction/report?'.http_build_query([
            'from_date' => '2026-12-02',
            'to_date' => '2026-12-01',
        ]))
            ->assertUnprocessable()
            ->assertJsonPath('status', 'error');
    }

    private function createTransaction(
        User $user,
        Wallet $wallet,
        Category $category,
        Event $event,
        string $date,
        int $amount,
    ): void {
        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'event_id' => $event->id,
            'date' => $date,
            'amount' => $amount,
            'note' => 'Test transaction',
        ]);
    }
}
