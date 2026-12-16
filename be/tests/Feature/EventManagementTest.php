<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_event_can_be_created_and_event_list_includes_linked_transaction_count(): void
    {
        $user = $this->createUser('event-owner@example.com');
        $event = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/event', [
                'name' => 'Company trip',
                'description' => null,
                'start_date' => '2026-09-20',
                'end_date' => '2026-09-21',
            ])
            ->assertOk()
            ->assertJsonPath('data.user_id', $user->id)
            ->assertJsonPath('data.is_completed', false)
            ->json('data');

        $wallet = Wallet::query()->create([
            'name' => 'Main wallet',
            'user_id' => $user->id,
            'wallet_type' => 'cash',
        ]);
        $category = Category::query()->create([
            'name' => 'Food',
            'type' => 'expense',
            'user_id' => $user->id,
        ]);
        Transaction::query()->create([
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'event_id' => $event['id'],
            'date' => '2026-09-20',
            'amount' => 45000,
            'note' => 'Dinner',
        ]);

        $this->getJson('/api/v1/event?per_page=10')
            ->assertOk()
            ->assertJsonPath('data.0.transactions_count', 1);
        $this->getJson('/api/v1/event/all')
            ->assertOk()
            ->assertJsonPath('data.0.transactions_count', 1);
        $this->getJson("/api/v1/event/{$event['id']}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Company trip');
    }

    public function test_event_can_be_updated_with_description_dates_and_completion_status(): void
    {
        $user = $this->createUser('event-update-owner@example.com');
        $this->actingAs($user, 'sanctum');
        $event = Event::query()->create([
            'user_id' => $user->id,
            'name' => 'Old name',
        ]);

        $this->putJson("/api/v1/event/{$event->id}", [
            'name' => 'Updated event',
            'description' => 'Updated description',
            'start_date' => '2026-12-01',
            'end_date' => '2026-12-03',
            'is_completed' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated event')
            ->assertJsonPath('data.description', 'Updated description')
            ->assertJsonPath('data.is_completed', true);

        $this->assertDatabaseHas('events', [
            'id' => $event->id,
            'start_date' => '2026-12-01',
            'end_date' => '2026-12-03',
            'is_completed' => true,
        ]);
    }

    private function createUser(string $email): User
    {
        return User::query()->create([
            'name' => 'Event User',
            'email' => $email,
            'password' => 'password',
        ]);
    }
}
