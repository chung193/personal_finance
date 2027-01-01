<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Budget;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BudgetManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_monthly_budgets_include_spending_for_that_month_and_user_only(): void
    {
        $user = $this->createUser('budget-owner@example.com');
        $otherUser = $this->createUser('other-budget-owner@example.com');
        $category = $this->createCategory($user, 'Food');
        $this->createCategory($user, 'Salary', 'income');
        $otherCategory = $this->createCategory($otherUser, 'Food');
        $wallet = $this->createWallet($user);
        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'month' => '2026-12',
            'amount' => 1000,
        ]);
        Budget::query()->create([
            'user_id' => $otherUser->id,
            'category_id' => $otherCategory->id,
            'month' => '2026-12',
            'amount' => 5000,
        ]);
        $this->createTransaction($user, $wallet, $category, '2026-12-03', 250);
        $this->createTransaction($user, $wallet, $category, '2026-11-30', 100);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/budget?month=2026-12')
            ->assertOk()
            ->assertJsonPath('data.total_budget', 1000)
            ->assertJsonPath('data.total_spent', 250)
            ->assertJsonPath('data.total_remaining', 750)
            ->assertJsonPath('data.budgets.0.category.name', 'Food');

        $this->getJson('/api/v1/budget/categories')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Food');
    }

    public function test_saving_budgets_replaces_the_month_and_rejects_foreign_or_income_categories(): void
    {
        $user = $this->createUser('budget-save-owner@example.com');
        $otherUser = $this->createUser('other-budget-save-owner@example.com');
        $firstCategory = $this->createCategory($user, 'Food');
        $secondCategory = $this->createCategory($user, 'Transport');
        $foreignCategory = $this->createCategory($otherUser, 'Foreign');
        $incomeCategory = $this->createCategory($user, 'Salary', 'income');
        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $firstCategory->id,
            'month' => '2026-12',
            'amount' => 300,
        ]);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/budget', [
                'month' => '2026-12',
                'items' => [
                    ['category_id' => $firstCategory->id, 'amount' => 1200],
                    ['category_id' => $secondCategory->id, 'amount' => 800],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.total_budget', 2000);

        $this->assertDatabaseCount('budgets', 2);
        $this->assertDatabaseHas('budgets', [
            'user_id' => $user->id,
            'category_id' => $firstCategory->id,
            'month' => '2026-12',
            'amount' => 1200,
        ]);

        foreach ([$foreignCategory, $incomeCategory] as $invalidCategory) {
            $this->putJson('/api/v1/budget', [
                'month' => '2026-12',
                'items' => [['category_id' => $invalidCategory->id, 'amount' => 100]],
            ])->assertUnprocessable();
        }

        $this->assertDatabaseCount('budgets', 2);
    }

    public function test_copy_previous_month_replaces_current_budgets_and_clear_deletes_them(): void
    {
        $user = $this->createUser('budget-copy-owner@example.com');
        $food = $this->createCategory($user, 'Food');
        $transport = $this->createCategory($user, 'Transport');
        $oldCategory = $this->createCategory($user, 'Old category');
        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $food->id,
            'month' => '2026-11',
            'amount' => 1200,
        ]);
        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $transport->id,
            'month' => '2026-11',
            'amount' => 500,
        ]);
        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $oldCategory->id,
            'month' => '2026-12',
            'amount' => 99,
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/budget/copy-previous', ['month' => '2026-12'])
            ->assertOk()
            ->assertJsonPath('data.copied_from', '2026-11')
            ->assertJsonPath('data.total_budget', 1700);

        $this->assertDatabaseMissing('budgets', [
            'user_id' => $user->id,
            'category_id' => $oldCategory->id,
            'month' => '2026-12',
        ]);
        $this->assertDatabaseCount('budgets', 4);

        $this->deleteJson('/api/v1/budget?month=2026-12')
            ->assertOk()
            ->assertJsonPath('data.deleted_count', 2);
        $this->assertDatabaseCount('budgets', 2);

        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $food->id,
            'month' => '2027-01',
            'amount' => 100,
        ]);
        $this->postJson('/api/v1/budget/copy-previous', ['month' => '2027-01'])
            ->assertUnprocessable();
        $this->assertDatabaseHas('budgets', [
            'user_id' => $user->id,
            'category_id' => $food->id,
            'month' => '2027-01',
            'amount' => 100,
        ]);
    }

    public function test_budget_alert_includes_the_month_and_excess_only_after_crossing_the_limit(): void
    {
        $this->freezeTime();
        $user = $this->createUser('alert@example.com');
        $category = $this->createCategory($user, 'Food');
        $wallet = $this->createWallet($user);
        $month = now()->format('Y-m');
        Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'month' => $month,
            'amount' => 10000,
        ]);
        $this->createTransaction($user, $wallet, $category, now()->toDateString(), 10000);
        $this->actingAs($user, 'sanctum')->getJson('/api/v1/notifications/summary')
            ->assertOk()->assertJsonMissing(['type' => 'budget']);

        $this->createTransaction($user, $wallet, $category, now()->toDateString(), 2500);
        $this->getJson('/api/v1/notifications/summary')->assertOk()
            ->assertJsonFragment([
                'type' => 'budget',
                'month' => $month,
                'message' => 'Food đã vượt ngân sách 2.500 đ.',
            ]);
    }

    public function test_budget_endpoints_require_authentication(): void
    {
        $this->getJson('/api/v1/budget?month=2026-12')->assertUnauthorized();
        $this->putJson('/api/v1/budget', ['month' => '2026-12', 'items' => []])->assertUnauthorized();
    }

    private function createUser(string $email): User
    {
        return User::create([
            'name' => 'Budget User',
            'email' => $email,
            'password' => 'password',
        ]);
    }

    private function createCategory(User $user, string $name, string $type = 'expense'): Category
    {
        return Category::query()->create([
            'user_id' => $user->id,
            'name' => $name,
            'type' => $type,
        ]);
    }

    private function createWallet(User $user): Wallet
    {
        return Wallet::query()->create([
            'user_id' => $user->id,
            'name' => 'Main wallet',
            'wallet_type' => 'cash',
        ]);
    }

    private function createTransaction(
        User $user,
        Wallet $wallet,
        Category $category,
        string $date,
        int $amount,
    ): void {
        Transaction::query()->create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'date' => $date,
            'amount' => $amount,
        ]);
    }
}
