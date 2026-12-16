<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_category_can_be_created_updated_and_listed_with_its_icon(): void
    {
        $user = User::create([
            'name' => 'Category Owner',
            'email' => 'category-owner@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');

        $this->postJson('/api/v1/category', [
            'name' => 'Food',
            'type' => 'expense',
            'icon' => 'utensils',
            'parent_id' => 0,
            'user_id' => $user->id,
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Food')
            ->assertJsonPath('data.icon', 'utensils');

        $category = Category::query()->firstOrFail();

        $this->putJson("/api/v1/category/{$category->id}", [
            'name' => 'Savings',
            'type' => 'income',
            'icon' => 'piggy-bank',
            'parent_id' => null,
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Savings')
            ->assertJsonPath('data.type', 'income')
            ->assertJsonPath('data.icon', 'piggy-bank');

        $this->getJson('/api/v1/category/all')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Savings')
            ->assertJsonPath('data.0.icon', 'piggy-bank');
    }

    public function test_multiple_categories_can_be_deleted(): void
    {
        $user = User::create([
            'name' => 'Category Owner',
            'email' => 'category-delete@example.com',
            'password' => 'password',
        ]);
        $this->actingAs($user, 'sanctum');
        $categories = collect(['Food', 'Transport', 'Keep'])
            ->map(fn (string $name) => Category::create([
                'name' => $name,
                'type' => 'expense',
                'icon' => 'tag',
                'user_id' => $user->id,
            ]));

        $this->deleteJson('/api/v1/category/bulk', [
            'ids' => $categories->take(2)->pluck('id')->all(),
        ])
            ->assertOk();

        $this->assertDatabaseCount('categories', 1);
        $this->assertDatabaseHas('categories', [
            'id' => $categories->last()->id,
            'name' => 'Keep',
        ]);
    }
}
