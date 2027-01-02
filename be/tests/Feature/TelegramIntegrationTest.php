<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\TelegramConnection;
use App\Infrastructure\Persistence\Models\User;
use App\Infrastructure\Persistence\Models\Wallet;
use App\Infrastructure\Integrations\TelegramClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TelegramIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/v1/integrations/telegram';

    private const TOKEN = '123456789:example_token_for_tests_only_123456789';

    private function click(string $data, array $headers, int $sender = 123): void
    {
        $this->postJson(self::URL.'/webhook', ['callback_query' => [
            'id' => 'callback', 'from' => ['id' => $sender], 'data' => $data,
            'message' => ['chat' => ['id' => 123, 'type' => 'private'], 'message_id' => 100],
        ]], $headers)->assertOk();
    }

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
        config(['app.url' => 'https://finance.example/public', 'services.telegram.token' => null,
            'services.telegram.username' => null, 'services.telegram.webhook_secret' => null]);
        $user = User::create(['name' => 'Owner', 'email' => 'bot@example.com', 'password' => 'password']);
        $this->actingAs($user, 'sanctum');
        $wallet = Wallet::create(['name' => 'Bank', 'amount' => 0, 'wallet_type' => 'bank']);
        $expense = Category::create(['name' => 'Chi', 'type' => 'expense']);
        $income = Category::create(['name' => 'Thu', 'type' => 'income']);
        $this->postJson(self::URL, ['wallet_id' => $wallet->id, 'expense_category_id' => $expense->id, 'income_category_id' => $income->id])->assertOk();
    }

    public function test_personal_bot_links_once_and_saves_private_messages_once(): void
    {
        $cash = Wallet::create(['name' => 'Tiền mặt', 'amount' => 0, 'wallet_type' => 'cash']);
        Http::fake([
            '*/getMe' => Http::response(['ok' => true, 'result' => ['is_bot' => true, 'id' => 123456789, 'username' => 'test_bot']]),
            'https://api.telegram.org/*' => Http::response(['ok' => true]),
        ]);
        $result = $this->postJson(self::URL.'/link', ['bot_token' => self::TOKEN])->assertOk()->json('data');
        $this->assertSame('https://t.me/test_bot?start='.$result['code'], $result['start_url']);
        $this->assertNotSame(self::TOKEN, TelegramConnection::first()->getRawOriginal('bot_token'));
        $this->getJson(self::URL)->assertJsonPath('data.personal', true)->assertDontSee(self::TOKEN);
        $hook = Http::recorded(fn ($request) => str_ends_with($request->url(), '/setWebhook'))->first()[0];
        $this->assertSame('https://finance.example/public/api/v1/integrations/telegram/webhook', $hook['url']);
        $this->assertContains('callback_query', $hook['allowed_updates']);
        $headers = ['X-Telegram-Bot-Api-Secret-Token' => $hook['secret_token']];
        $send = fn (string $text, int $id, int $chat = 123, string $type = 'private') => $this->postJson(self::URL.'/webhook', [
            'message' => ['chat' => ['id' => $chat, 'type' => $type], 'message_id' => $id, 'text' => $text],
        ], $headers)->assertOk();
        $this->postJson(self::URL.'/webhook')->assertForbidden();
        $send('/start '.$result['code'], 1);
        $this->getJson(self::URL)->assertJsonPath('data.connected', true);
        $send('/start '.$result['code'], 2, 456);
        $send('50k cafe', 3, 456);
        $send('50k cafe', 4, 123, 'group');
        $send('/help', 5);
        $this->assertDatabaseCount('transactions', 0);
        $send('chi 50000 ăn trưa tien mat', 6);
        $send('chi 50000 ăn trưa tien mat', 6);
        $send('thu 2tr lương', 7);
        $this->assertDatabaseCount('transactions', 0);
        $this->click('tx:6:1:save:0', $headers, 456);
        $this->assertDatabaseCount('transactions', 0);
        $this->click('tx:6:1:save:0', $headers);
        $this->click('tx:6:1:save:0', $headers);
        $this->click('tx:7:1:save:0', $headers);
        $this->assertDatabaseCount('transactions', 2);
        $this->assertDatabaseHas('transactions', ['wallet_id' => $cash->id, 'amount' => 50000, 'note' => 'ăn trưa']);
        $this->assertDatabaseHas('transactions', ['amount' => 2000000, 'category_id' => Category::where('type', 'income')->value('id')]);
        $this->deleteJson(self::URL)->assertOk();
        $this->postJson(self::URL.'/webhook', [], $headers)->assertForbidden();
        $this->assertDatabaseCount('telegram_connections', 0);
    }

    public function test_identical_draft_edit_is_treated_as_success(): void
    {
        config(['services.telegram.token' => 'test-token']);
        Http::fake([
            'https://api.telegram.org/*' => Http::response([
                'ok' => false,
                'description' => 'Bad Request: Message not modified. The new content is identical to the current one.',
            ], 400),
        ]);

        $client = new TelegramClient;

        $this->assertTrue($client->telegramPost('editMessageText', ['chat_id' => '123', 'message_id' => 100]));
    }

    public function test_inline_picker_changes_type_category_event_and_wallet_before_saving(): void
    {
        config(['services.telegram.token' => 'shared', 'services.telegram.webhook_secret' => 'test-secret']);
        Http::fake(['https://api.telegram.org/*' => Http::response(['ok' => true])]);
        $headers = ['X-Telegram-Bot-Api-Secret-Token' => 'test-secret'];
        TelegramConnection::first()->update(['chat_id' => '123']);
        $bonus = Category::create(['name' => 'Thưởng', 'type' => 'income']);
        $food = Category::create(['name' => 'Ăn uống', 'type' => 'expense']);
        $event = Event::create(['name' => 'Đà Lạt']);
        $closed = Event::create(['name' => 'Hết hạn', 'is_completed' => true]);
        $cash = Wallet::create(['name' => 'Tiền mặt', 'amount' => 0, 'wallet_type' => 'cash']);
        $send = fn ($id) => $this->postJson(self::URL.'/webhook', ['message' => [
            'chat' => ['id' => 123, 'type' => 'private'], 'message_id' => $id, 'text' => '50k an uong da lat',
        ]], $headers)->assertOk();
        $send(8);
        Http::assertSent(fn ($request) => str_contains($request['text'] ?? '', 'Danh mục: Ăn uống')
            && str_contains($request['text'], 'Sự kiện: Đà Lạt')
            && $request['reply_markup']['inline_keyboard'][2][0]['callback_data'] === 'tx:8:1:save:0');
        $this->click('tx:8:1:income:0', $headers);
        $this->click('tx:8:2:category:0', $headers);
        Http::assertSent(fn ($request) => str_contains($request['text'] ?? '', 'Chọn danh mục:')
            && collect($request['reply_markup']['inline_keyboard'])->flatten(1)->pluck('text')->contains('Thưởng')
            && ! str_contains(json_encode($request['reply_markup'], JSON_UNESCAPED_UNICODE), 'Ăn uống'));
        $this->click("tx:8:2:pick_category:{$food->id}", $headers);
        $this->click("tx:8:2:pick_category:{$bonus->id}", $headers);
        $this->click('tx:8:3:pick_event:0', $headers);
        $this->click("tx:8:4:pick_event:{$closed->id}", $headers);
        $this->click("tx:8:4:pick_event:{$event->id}", $headers);
        $this->click("tx:8:5:pick_wallet:{$cash->id}", $headers);
        $this->click('tx:8:1:save:0', $headers);
        $this->assertDatabaseCount('transactions', 0);
        $this->click('tx:8:6:save:0', $headers);
        $this->assertDatabaseHas('transactions', ['category_id' => $bonus->id, 'wallet_id' => $cash->id, 'event_id' => $event->id, 'amount' => 50000]);
        $send(9);
        $this->click('tx:9:1:cancel:0', $headers);
        $this->click('tx:9:1:save:0', $headers);
        $send(10);
        $this->travel(16)->minutes();
        $this->click('tx:10:1:save:0', $headers);
        $this->assertDatabaseCount('transactions', 1);
        $send(11);
        $event->update(['is_completed' => true]);
        $this->click('tx:11:1:save:0', $headers);
        $this->assertDatabaseCount('transactions', 1);
        $this->click('tx:11:1:event:0', $headers);
        Http::assertSent(fn ($request) => str_contains($request['text'] ?? '', 'Không có sự kiện đang mở.'));
        $this->click('tx:11:1:pick_event:0', $headers);
        $this->click('tx:11:2:save:0', $headers);
        $this->assertDatabaseHas('transactions', ['category_id' => $food->id, 'event_id' => null, 'amount' => 50000]);
    }

    public function test_link_requires_https_and_valid_bot(): void
    {
        config(['app.url' => 'http://localhost']);
        $this->postJson(self::URL.'/link', ['bot_token' => self::TOKEN])->assertStatus(503);
        Http::assertNothingSent();
        config(['app.url' => 'https://finance.example']);
        Http::fake(['*/getMe' => Http::response(['ok' => false], 401)]);
        $this->postJson(self::URL.'/link', ['bot_token' => self::TOKEN])->assertUnprocessable();
        $this->assertNull(TelegramConnection::first()->bot_token);
    }

    public function test_shared_bot_expires_unused_codes(): void
    {
        config(['services.telegram.token' => 'shared', 'services.telegram.username' => 'shared_bot', 'services.telegram.webhook_secret' => 'shared-secret']);
        Http::fake(['https://api.telegram.org/*' => Http::response(['ok' => true])]);
        $code = $this->postJson(self::URL.'/link')->assertOk()->json('data.code');
        $this->travel(11)->minutes();
        $this->postJson(self::URL.'/webhook', ['message' => ['chat' => ['id' => 123, 'type' => 'private'], 'text' => '/start '.$code]],
            ['X-Telegram-Bot-Api-Secret-Token' => 'shared-secret'])->assertOk();
        $this->getJson(self::URL)->assertJsonPath('data.connected', false);
    }

    public function test_bot_secret_cannot_link_or_write_to_another_account(): void
    {
        Http::fake(['https://api.telegram.org/*' => Http::response(['ok' => true])]);
        $first = TelegramConnection::firstOrFail();
        $first->forceFill(['bot_id' => '123456789', 'bot_token' => self::TOKEN, 'secret_hash' => hash('sha256', 'first'), 'chat_id' => '111'])->save();
        $owner = User::create(['name' => 'Other', 'email' => 'other@example.com', 'password' => 'password']);
        $other = new TelegramConnection;
        $other->forceFill(['user_id' => $owner->id, 'bot_id' => '987654321', 'bot_token' => 'other-token',
            'secret_hash' => hash('sha256', 'second'), 'link_code' => 'ABCD123456', 'link_expires_at' => now()->addMinutes(10)])->save();
        $message = ['chat' => ['id' => 111, 'type' => 'private'], 'message_id' => 1, 'text' => '50k cafe'];
        $this->postJson(self::URL.'/webhook', ['message' => $message], ['X-Telegram-Bot-Api-Secret-Token' => 'second'])->assertOk();
        $this->assertDatabaseCount('transactions', 0);
        $message['chat']['id'] = 222;
        $message['text'] = '/start ABCD123456';
        $this->postJson(self::URL.'/webhook', ['message' => $message], ['X-Telegram-Bot-Api-Secret-Token' => 'first'])->assertOk();
        $this->assertNull($other->refresh()->chat_id);
        $this->assertSame('ABCD123456', $other->link_code);
    }
}
