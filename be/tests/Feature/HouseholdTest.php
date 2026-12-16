<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class HouseholdTest extends TestCase
{
    use RefreshDatabase;

    private function account(string $name): User
    {
        return User::create(['name' => $name, 'email' => $name.'@example.com', 'password' => 'password']);
    }

    public function test_quick_expense_category_is_available_to_its_creator(): void
    {
        $name = 'Cà phê & trà sữa';
        $this->actingAs($this->account('coffee'))->postJson('/api/v1/category', [
            'name' => $name, 'parent_id' => 0, 'type' => 'expense',
        ])->assertOk()->assertJsonPath('data.name', $name);
        $this->getJson('/api/v1/category/all')->assertJsonFragment(['name' => $name]);
    }

    public function test_family_access_and_invite_rotation(): void
    {
        $owner = $this->account('owner');
        $guest = $this->account('guest');
        $url = '/api/v1/families';
        $family = $this->actingAs($owner)->postJson($url, ['name' => 'Nhà'])->assertOk()->json('data.0');
        $book = $url.'/'.$family['id'];
        $this->actingAs($guest)->getJson($book.'?month=2026-12')->assertNotFound();
        $this->postJson($url.'/join', ['invite' => $family['invite']])->assertOk()->assertJsonMissingPath('data.0.invite');
        $this->postJson($url.'/join', ['invite' => $family['invite']])->assertStatus(422);
        $this->postJson($book.'/entries')->assertNotFound();
        $this->postJson($book.'/wallets', ['name' => 'Test', 'amount' => 0])->assertForbidden();
    }

    public function test_normal_transactions_flow_into_family_reports_only_after_joining(): void
    {
        $this->travelTo(now('Asia/Ho_Chi_Minh')->setDate(2027, 3, 10)->startOfDay());
        $owner = $this->account('parent');
        $guest = $this->account('member');
        $url = '/api/v1/families';
        $family = $this->actingAs($owner)->postJson($url, ['name' => 'Nhà'])->json('data.0');
        $book = $url.'/'.$family['id'];
        $this->postJson($book.'/wallets', ['name' => 'Quỹ', 'amount' => 100000])->assertNoContent();
        $shared = $this->getJson($url.'/wallets')->assertOk()->json('data.0.id');
        $this->getJson('/api/v1/wallet/all')->assertJsonCount(0, 'data');
        $this->deleteJson('/api/v1/wallet/'.$shared)->assertNotFound();
        $this->actingAs($guest)->getJson($url.'/wallets')->assertJsonCount(0, 'data');
        $private = $this->postJson('/api/v1/wallet', ['name' => 'Bank', 'amount' => 900000, 'icon' => 'bank'])->json('data.id');
        $category = $this->postJson('/api/v1/category', ['name' => 'Cafe', 'type' => 'expense', 'parent_id' => 0])->json('data.id');
        $payment = ['category_id' => $category, 'amount' => 20000, 'note' => 'Coffee', 'name' => 'Coffee'];
        $tx = '/api/v1/transaction';
        $this->postJson($tx, $payment + ['wallet_id' => $shared, 'date' => '2027-03-12'])->assertStatus(422);
        $this->postJson($tx, $payment + ['wallet_id' => $private, 'date' => '2027-03-10'])->assertOk();
        $this->travel(1)->day();
        $this->postJson($url.'/join', ['invite' => $family['invite']])->assertOk();
        $this->postJson($tx, $payment + ['wallet_id' => $shared, 'date' => '2027-03-10'])->assertStatus(422);
        $this->postJson($tx, $payment + ['wallet_id' => $private, 'date' => '2027-03-11'])->assertOk();
        $id = $this->postJson($tx, $payment + ['wallet_id' => $shared, 'date' => '2027-03-11'])->assertOk()->json('data.id');
        $this->getJson($tx.'/report')->assertJsonPath('data.transactions.0.wallet.name', 'Quỹ');
        $this->actingAs($owner)->getJson($book.'?year=2027')->assertOk()->assertJsonCount(2, 'data.transactions')
            ->assertJsonPath('data.wallets.0.amount', 80000)->assertJsonMissingPath('data.transactions.1.wallet.amount');
        $this->getJson($tx.'/report')->assertJsonCount(0, 'data.transactions');
        $this->deleteJson($tx.'/'.$id)->assertNotFound();
        $this->actingAs($guest)->deleteJson($tx.'/'.$id)->assertSuccessful();
        $this->actingAs($owner)->getJson($book.'?month=2027-03')->assertJsonCount(1, 'data.transactions')->assertJsonPath('data.wallets.0.amount', 100000);
    }

    public function test_family_wallet_activity_does_not_cross_groups_or_expose_history_to_new_members(): void
    {
        $host = $this->account('host');
        $guest = $this->account('newcomer');
        $this->travelTo(now('Asia/Ho_Chi_Minh')->setDate(2027, 3, 10)->startOfDay());
        $url = '/api/v1/families';
        $first = $this->actingAs($host)->postJson($url, ['name' => 'First'])->json('data.0');
        $second = collect($this->postJson($url, ['name' => 'Second'])->json('data'))->firstWhere('name', 'Second');
        $book = $url.'/'.$first['id'];
        $this->postJson($book.'/wallets', ['name' => 'Quỹ', 'amount' => 0])->assertNoContent();
        $wallet = $this->getJson($url.'/wallets')->json('data.0.id');
        $cat = $this->postJson('/api/v1/category', ['name' => 'Pay', 'type' => 'income', 'parent_id' => 0])->json('data.id');
        $payment = ['category_id' => $cat, 'wallet_id' => $wallet, 'amount' => 30000, 'note' => 'Test', 'name' => 'Test'];
        $this->postJson('/api/v1/transaction', $payment + ['date' => '2027-03-10'])->assertOk();
        $this->travel(1)->day();
        $this->actingAs($guest)->postJson($url.'/join', ['invite' => $first['invite']])->assertOk();
        $this->getJson($book.'?year=2027')->assertJsonCount(0, 'data.transactions')->assertJsonPath('data.wallets.0.amount', 30000);
        $this->actingAs($host)->postJson('/api/v1/transaction', $payment + ['date' => '2027-03-11'])->assertOk();
        $this->getJson($url.'/'.$second['id'].'?year=2027')->assertJsonCount(0, 'data.transactions')->assertJsonCount(0, 'data.wallets');
        $this->actingAs($guest)->getJson($book.'?year=2027')->assertJsonCount(1, 'data.transactions')->assertJsonPath('data.wallets.0.amount', 60000);
    }

    public function test_member_can_share_reclaim_and_keep_balance_when_group_dissolves(): void
    {
        $host = $this->account('host');
        $member = $this->account('member');
        $stranger = $this->account('stranger');
        $url = '/api/v1/families';
        $today = now('Asia/Ho_Chi_Minh')->toDateString();
        $group = $this->actingAs($host)->postJson($url, ['name' => 'Home'])->json('data.0');
        $book = $url.'/'.$group['id'];
        $this->postJson($book.'/wallets', ['name' => 'Cash', 'amount' => 12000])->assertNoContent();
        $this->actingAs($member)->postJson($url.'/join', ['invite' => $group['invite']])->assertOk();
        $wallet = $this->postJson('/api/v1/wallet', ['wallet_type' => 'bank', 'name' => 'Bank', 'amount' => 100000, 'icon' => 'bank'])->json('data.id');
        $share = $book.'/wallets/'.$wallet;
        $this->deleteJson($book)->assertForbidden();
        $this->actingAs($stranger)->putJson($share)->assertForbidden();
        $this->actingAs($host)->putJson($share)->assertNotFound();
        $invite = $this->getJson($url)->json('data.0.invite');
        $this->actingAs($member)->putJson($share)->assertNoContent();
        $this->putJson($share)->assertStatus(409);
        $this->getJson('/api/v1/wallet/all')->assertJsonCount(0, 'data');
        $this->actingAs($host)->deleteJson($share)->assertNotFound();
        $cat = $this->postJson('/api/v1/category', ['name' => 'Coffee', 'type' => 'expense', 'parent_id' => 0])->json('data.id');
        $payment = ['category_id' => $cat, 'wallet_id' => $wallet, 'amount' => 20000, 'note' => 'Cafe', 'name' => 'Cafe', 'date' => $today];
        $this->postJson('/api/v1/transaction', $payment)->assertOk();
        $this->getJson($url.'/wallets')->assertJsonFragment(['amount' => 80000]);
        $this->actingAs($member)->deleteJson($share)->assertNoContent();
        $this->getJson('/api/v1/wallet/all')->assertJsonPath('data.0.amount', 80000);
        $this->getJson($book.'?month='.substr($today, 0, 7))->assertJsonCount(1, 'data.transactions');
        $this->actingAs($host)->postJson('/api/v1/transaction', $payment)->assertStatus(422);
        $this->actingAs($member)->putJson($share)->assertNoContent();
        $this->actingAs($host)->postJson('/api/v1/transaction', $payment)->assertOk();
        $this->deleteJson($book)->assertNoContent();
        $this->getJson($url)->assertJsonCount(0, 'data');
        $this->getJson($url.'/wallets')->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/wallet/all')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Cash');
        $this->getJson('/api/v1/transaction/report')->assertJsonCount(2, 'data.transactions')->assertJsonPath('data.transactions.0.wallet.name', 'Bank');
        $this->postJson('/api/v1/transaction', $payment)->assertStatus(422);
        $this->actingAs($member)->getJson($book.'?year=2027')->assertNotFound();
        $this->getJson('/api/v1/wallet/all')->assertJsonPath('data.0.amount', 60000)->assertJsonPath('data.0.wallet_type', 'bank');
        $this->actingAs($stranger)->postJson($url.'/join', ['invite' => $invite])->assertStatus(422);
    }

    public function test_due_dates_privacy_and_reminders(): void
    {
        $this->travelTo(now('Asia/Ho_Chi_Minh')->setDate(2027, 1, 27)->startOfDay());
        $user = $this->account('alice');
        $url = '/api/v1/subscriptions';
        $row = $this->actingAs($user)->postJson($url, ['name' => 'Music', 'due' => '2027-01-31', 'months' => 1, 'amount' => 50000, 'lead' => 3])->assertOk()->json('data.0');
        $this->getJson('/api/v1/notifications/summary')->assertJsonMissing(['type' => 'subscription']);
        $this->travel(1)->day();
        $this->getJson('/api/v1/notifications/summary')->assertJsonFragment(['type' => 'subscription']);
        $path = $url.'/'.$row['id'];
        $this->actingAs($this->account('bob'))->deleteJson($path)->assertNotFound();
        $this->actingAs($user)->postJson($path.'/paid', $row)->assertJsonPath('data.0.due', '2027-02-28');
        $this->postJson($path.'/paid', $row)->assertStatus(409);
        $this->postJson($path.'/paid', ['due' => '2027-02-28'])->assertJsonPath('data.0.due', '2027-03-31');
    }

    public function test_card_reminder_is_private_and_stops_after_payment(): void
    {
        $this->travelTo(now('Asia/Ho_Chi_Minh')->setDate(2027, 1, 28)->startOfDay());
        $user = $this->account('cardholder');
        $id = DB::table('wallets')->insertGetId(['user_id' => $user->id, 'name' => 'Card', 'wallet_type' => 'credit_card']);
        $body = ['wallet_id' => $id, 'due' => '2027-01-31', 'months' => 1, 'amount' => 0, 'lead' => 3];
        $this->actingAs($this->account('other'))->postJson('/api/v1/subscriptions', $body)->assertStatus(422);
        $row = $this->actingAs($user)->postJson('/api/v1/subscriptions', $body)->assertOk()->json('data.0');
        $this->postJson('/api/v1/subscriptions', $body)->assertStatus(422);
        $this->getJson('/api/v1/notifications/summary')->assertJsonFragment(['type' => 'credit_card']);
        $this->postJson('/api/v1/subscriptions/'.$row['id'].'/paid', $body)->assertJsonPath('data.0.due', '2027-02-28');
        $this->getJson('/api/v1/notifications/summary')->assertJsonMissing(['type' => 'credit_card']);
    }

    public function test_fcm_check_resolves_paths_relative_to_artisan_from_another_directory(): void
    {
        $file = tempnam(storage_path(), 'test-fcm');
        $cwd = getcwd();
        try {
            openssl_pkey_export(openssl_pkey_new(['private_key_bits' => 2048]), $key);
            file_put_contents($file, json_encode(['private_key' => $key, 'project_id' => 'test', 'client_email' => 'fake@example.com']));
            chdir(sys_get_temp_dir());
            $path = '../'.basename(base_path()).'/storage/'.basename($file);
            config(['services.fcm.credentials' => $path, 'services.fcm.project_id' => 'test']);
            $this->artisan('finance:push-reminders --check')->assertSuccessful();
            config(['services.fcm.credentials' => $path.'\\']);
            $this->artisan('finance:push-reminders --check')->assertFailed();
        } finally {
            chdir($cwd);
            unlink($file);
        }
    }

    public function test_push_is_generic_and_only_sent_once_per_device_per_day(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['access_token' => 'test-access']),
            'fcm.googleapis.com/*' => Http::response(['name' => 'ok']),
            '*' => Http::response([], 500),
        ]);
        $this->actingAs($this->account('device'));
        $token = str_repeat('a', 50);
        $this->postJson('/api/v1/push-device', ['token' => $token])->assertNoContent();
        $this->postJson('/api/v1/subscriptions', [
            'name' => 'Music', 'due' => now('Asia/Ho_Chi_Minh')->addDays(2)->toDateString(),
            'amount' => 20000, 'lead' => 2, 'months' => 1,
        ])->assertOk();
        $file = tempnam(sys_get_temp_dir(), 'test-fcm');
        try {
            openssl_pkey_export(openssl_pkey_new(['private_key_bits' => 2048]), $key);
            file_put_contents($file, json_encode(['private_key' => $key, 'project_id' => 'test', 'client_email' => 'fake@example.com']));
            config(['services.fcm.credentials' => $file, 'services.fcm.enabled' => false, 'services.fcm.project_id' => 'wrong']);
            $this->artisan('finance:push-reminders --check')->assertFailed();
            config(['services.fcm.project_id' => 'test']);
            $this->artisan('finance:push-reminders --check')->assertSuccessful();
            $this->artisan('finance:push-reminders')->assertFailed();
            Http::assertNothingSent();
            config(['services.fcm.enabled' => true]);
            $this->artisan('finance:push-reminders')->assertSuccessful();
            $this->artisan('finance:push-reminders')->assertSuccessful();
            Http::assertSentCount(2);
            Http::assertSent(fn ($request) => ($request['message']['data'] ?? null) === ['sync' => 'payments']);
        } finally {
            unlink($file);
        }
    }

    public function test_wallet_form_shares_the_card_schedule_and_preserves_the_anchor(): void
    {
        $this->actingAs($this->account('wallet'));
        $card = ['name' => 'VCB', 'icon' => 'bank', 'amount' => 0, 'wallet_type' => 'credit_card', 'credit_limit' => 5000000];
        $schedule = ['due' => '2027-01-31', 'lead' => 3, 'amount' => 200000];
        $wallet = $this->postJson('/api/v1/wallet', $card + ['card_reminder' => $schedule])
            ->assertOk()->assertJsonPath('data.card_reminder.lead', 3)->json('data.id');
        $url = '/api/v1/wallet/'.$wallet;
        $this->getJson('/api/v1/wallet/all')->assertJsonPath('data.0.card_reminder.amount', 200000);
        $id = $this->getJson('/api/v1/subscriptions')->assertJsonCount(1, 'data')->json('data.0.id');
        $this->postJson('/api/v1/subscriptions/'.$id.'/paid', $schedule)->assertJsonPath('data.0.due', '2027-02-28');
        $this->putJson($url, ['name' => 'New'])->assertJsonPath('data.card_reminder.due', '2027-02-28');
        $this->putJson($url, ['card_reminder' => ['due' => '2027-02-28', 'lead' => 0]])->assertOk();
        $this->postJson('/api/v1/subscriptions/'.$id.'/paid', ['due' => '2027-02-28'])
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.due', '2027-03-31')->assertJsonPath('data.0.name', 'New');
        $this->putJson($url, ['card_reminder' => null])->assertOk()->assertJsonPath('data.card_reminder', null);
        $this->assertDatabaseCount('subscriptions', 0);
        $this->putJson($url, ['card_reminder' => $schedule])->assertOk();
        $this->putJson($url, ['wallet_type' => 'bank'])->assertOk();
        $this->assertDatabaseCount('subscriptions', 0);
        $this->putJson($url, ['name' => 'Bad', 'card_reminder' => $schedule])->assertStatus(422);
        $this->assertDatabaseHas('wallets', ['id' => $wallet, 'name' => 'New']);
        $this->putJson($url, ['card_reminder' => ['lead' => 366]])->assertStatus(422);
    }
}
