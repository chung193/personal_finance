<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TransactionCodeTest extends TestCase
{
    use RefreshDatabase;

    public function test_transaction_code_is_generated_when_creating_a_transaction(): void
    {
        [$user, $wallet, $category] = $this->fixtures();

        $transaction = Transaction::query()->create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'amount' => 50000,
            'date' => '2026-12-28',
            'note' => 'cafe',
        ]);

        $this->assertMatchesRegularExpression('/^GD-20261228-[A-Z0-9]{4}$/', $transaction->transaction_code);
    }

    public function test_existing_transaction_without_code_gets_one_when_saved(): void
    {
        [$user, $wallet, $category] = $this->fixtures();

        $id = DB::table('transactions')->insertGetId([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'amount' => 20000,
            'date' => '2026-12-27',
            'note' => 'legacy',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $transaction = Transaction::query()->findOrFail($id);
        $this->assertNull($transaction->transaction_code);

        $transaction->note = 'legacy updated';
        $transaction->save();

        $this->assertMatchesRegularExpression('/^GD-20261227-[A-Z0-9]{4}$/', $transaction->fresh()->transaction_code);
    }

    public function test_api_create_transaction_returns_generated_code(): void
    {
        [$user, $wallet, $category] = $this->fixtures();
        $this->actingAs($user, 'sanctum');

        $response = $this->postJson('/api/v1/transaction', [
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'amount' => 30000,
            'date' => '2026-12-28',
            'note' => 'cafe',
            'name' => 'cafe',
        ])
            ->assertOk()
            ->assertJsonPath('data.note', 'cafe');

        $this->assertMatchesRegularExpression('/^GD-20261228-[A-Z0-9]{4}$/', (string) $response->json('data.transaction_code'));
        $code = Transaction::query()->latest('id')->value('transaction_code');
        $this->assertMatchesRegularExpression('/^GD-20261228-[A-Z0-9]{4}$/', $code);
    }

    /** @return array{User, Wallet, Category} */
    private function fixtures(): array
    {
        $user = User::create([
            'name' => 'Code Owner',
            'email' => 'code-owner@example.com',
            'password' => 'password',
        ]);
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $category = Category::create([
            'name' => 'Food',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);

        return [$user, $wallet, $category];
    }
}
