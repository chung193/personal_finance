<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoanManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_loan_transaction_defaults_to_pending_and_can_be_completed(): void
    {
        $user = $this->createUser('loan-owner@example.com');
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $category = Category::create([
            'name' => 'Cho vay',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        Category::create([
            'name' => 'Thu hồi cho vay',
            'type' => 'income',
            'user_id' => $user->id,
        ]);

        $transaction = $this->postJson('/api/v1/transaction', [
            'name' => 'Cho vay',
            'date' => '2026-12-01',
            'amount' => 500,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'user_id' => $user->id,
        ])
            ->assertSuccessful()
            ->assertJsonPath('data.status', Transaction::STATUS_PENDING)
            ->assertJsonPath('data.loan_type', Transaction::LOAN_TYPE_LENDING)
            ->json('data');

        $this->actingAs($user, 'sanctum')
            ->patchJson("/api/v1/transaction/{$transaction['id']}/status", [
                'status' => Transaction::STATUS_COMPLETED,
            ])
            ->assertOk()
            ->assertJsonPath('data.transaction.status', Transaction::STATUS_COMPLETED)
            ->assertJsonPath('data.transaction.loan_type', Transaction::LOAN_TYPE_LENDING)
            ->assertJsonPath('data.repayment.loan_transaction_id', $transaction['id'])
            ->assertJsonPath('data.repayment.amount', 500);

        $this->assertDatabaseHas('transactions', [
            'id' => $transaction['id'],
            'status' => Transaction::STATUS_COMPLETED,
        ]);
        $this->assertDatabaseHas('transactions', [
            'loan_transaction_id' => $transaction['id'],
            'category_id' => Category::query()->where('name', 'Thu hồi cho vay')->value('id'),
            'amount' => 500,
            'status' => Transaction::STATUS_COMPLETED,
        ]);

        $this->patchJson("/api/v1/transaction/{$transaction['id']}/status", [
            'status' => Transaction::STATUS_COMPLETED,
        ])
            ->assertOk()
            ->assertJsonPath('data.repayment', null);

        $this->assertDatabaseCount('transactions', 2);
    }

    public function test_completing_a_partially_repaid_loan_adds_only_the_remaining_amount(): void
    {
        $user = $this->createUser('partial-loan-owner@example.com');
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $loanCategory = Category::create([
            'name' => 'Cho vay',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        $repaymentCategory = Category::create([
            'name' => 'Thu hồi cho vay',
            'type' => 'income',
            'user_id' => $user->id,
        ]);
        $loan = $this->createTransaction($user, $wallet, $loanCategory, Transaction::STATUS_PENDING);
        $existingRepayment = Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $repaymentCategory->id,
            'loan_transaction_id' => $loan->id,
            'date' => '2026-12-02',
            'amount' => 200,
            'note' => 'Partial repayment',
            'status' => Transaction::STATUS_COMPLETED,
        ]);

        $this->actingAs($user, 'sanctum')
            ->patchJson("/api/v1/transaction/{$loan->id}/status", [
                'status' => Transaction::STATUS_COMPLETED,
            ])
            ->assertOk()
            ->assertJsonPath('data.repayment.amount', 300)
            ->assertJsonPath('data.repayment.loan_transaction_id', $loan->id);

        $newRepayment = Transaction::query()
            ->where('loan_transaction_id', $loan->id)
            ->where('id', '!=', $existingRepayment->id)
            ->firstOrFail();

        $this->deleteJson('/api/v1/transaction/bulk', ['ids' => [$newRepayment->id]])
            ->assertOk();

        $this->assertSame(Transaction::STATUS_PENDING, $loan->fresh()->status);
    }

    public function test_deleting_a_repayment_wallet_reopens_the_linked_loan(): void
    {
        $user = $this->createUser('wallet-loan-owner@example.com');
        $this->actingAs($user, 'sanctum');
        $loanWallet = Wallet::create([
            'name' => 'Loan wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $repaymentWallet = Wallet::create([
            'name' => 'Repayment wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $loanCategory = Category::create([
            'name' => 'Cho vay',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        $repaymentCategory = Category::create([
            'name' => 'Thu hồi cho vay',
            'type' => 'income',
            'user_id' => $user->id,
        ]);
        $loan = $this->createTransaction($user, $loanWallet, $loanCategory, Transaction::STATUS_COMPLETED);
        Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $repaymentWallet->id,
            'category_id' => $repaymentCategory->id,
            'loan_transaction_id' => $loan->id,
            'date' => '2026-12-02',
            'amount' => 500,
            'note' => 'Repayment',
            'status' => Transaction::STATUS_COMPLETED,
        ]);

        $this->deleteJson("/api/v1/wallet/{$repaymentWallet->id}")
            ->assertNoContent();

        $this->assertSame(Transaction::STATUS_PENDING, $loan->fresh()->status);
    }

    public function test_a_stale_completed_status_is_still_reported_as_outstanding(): void
    {
        $user = $this->createUser('stale-loan-owner@example.com');
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $category = Category::create([
            'name' => 'Cho vay',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        Category::create([
            'name' => 'Thu hồi cho vay',
            'type' => 'income',
            'user_id' => $user->id,
        ]);

        $loan = $this->createTransaction($user, $wallet, $category, Transaction::STATUS_COMPLETED);

        $this->getJson('/api/v1/transaction/report')
            ->assertOk()
            ->assertJsonPath('data.transactions.0.loan_type', Transaction::LOAN_TYPE_LENDING)
            ->assertJsonPath('data.transactions.0.status', Transaction::STATUS_COMPLETED)
            ->assertJsonPath('data.transactions.0.remaining_amount', 500);

        $this->patchJson("/api/v1/transaction/{$loan->id}/status", [
            'status' => Transaction::STATUS_COMPLETED,
        ])
            ->assertOk()
            ->assertJsonPath('data.repayment.amount', 500);
    }

    public function test_loan_status_cannot_be_changed_for_an_ordinary_or_foreign_transaction(): void
    {
        $owner = $this->createUser('loan-owner@example.com');
        $otherUser = $this->createUser('other-owner@example.com');
        $wallet = Wallet::create([
            'name' => 'Main wallet',
            'user_id' => $owner->id,
            'wallet_type' => 'cash',
        ]);
        $otherWallet = Wallet::create([
            'name' => 'Other wallet',
            'user_id' => $otherUser->id,
            'wallet_type' => 'cash',
        ]);
        $loanCategory = Category::create([
            'name' => 'Đi vay',
            'type' => 'income',
            'user_id' => $otherUser->id,
        ]);
        $ordinaryCategory = Category::create([
            'name' => 'Food',
            'type' => 'expense',
            'user_id' => $owner->id,
        ]);
        $loan = $this->createTransaction($otherUser, $otherWallet, $loanCategory, Transaction::STATUS_PENDING);
        $ordinary = $this->createTransaction($owner, $wallet, $ordinaryCategory, Transaction::STATUS_COMPLETED);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/transaction/{$loan->id}/status", [
                'status' => Transaction::STATUS_COMPLETED,
            ])
            ->assertNotFound();

        $this->patchJson("/api/v1/transaction/{$ordinary->id}/status", [
            'status' => Transaction::STATUS_PENDING,
        ])->assertUnprocessable();
    }

    private function createUser(string $email): User
    {
        return User::create([
            'name' => 'Loan Test User',
            'email' => $email,
            'password' => 'password',
        ]);
    }

    private function createTransaction(
        User $user,
        Wallet $wallet,
        Category $category,
        string $status,
    ): Transaction {
        return Transaction::create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'date' => '2026-12-01',
            'amount' => 500,
            'note' => 'Loan test',
            'status' => $status,
        ]);
    }
}
