<?php

namespace App\Application\Services;

use App\Domain\Contracts\TelegramClientInterface;
use App\Domain\Contracts\TelegramWebhookServiceInterface;
use App\Domain\Repositories\TelegramRepositoryInterface;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class TelegramWebhookService implements TelegramWebhookServiceInterface
{
    private const HELP = "Nhắn riêng để tạo bản nháp:\n50k cà phê\nchi 50000 ăn trưa\nthu 2tr lương\nchi 80k Ăn uống Đà Lạt Tiền mặt\nCó thể ghi tên danh mục, sự kiện đang mở và tên ví ở cuối câu. Dùng các nút Thu/Chi, Danh mục, Sự kiện, Ví để đổi. Chỉ ghi tiền khi bấm Lưu. Bấm Hủy để bỏ.";

    public function __construct(private TelegramRepositoryInterface $repository, private TelegramClientInterface $client, private TelegramParser $parser) {}

    public function handle(string $provided, array $update): bool
    {
        $secret = (string) config('services.telegram.webhook_secret');

        $id = null;
        $this->client->useToken(null);
        if (! $secret || ! hash_equals($secret, $provided)) {
            $personal = $provided ? $this->repository->personal($provided) : null;
            if (! $personal?->botToken()) {
                return false;
            }
            $id = $personal->id;
            $this->client->useToken($personal->botToken());
        }
        if (is_array($update['callback_query'] ?? null)) {
            $this->callback($id, $update['callback_query']);
        } else {
            $this->message($id, $update['message'] ?? null);
        }

        return true;
    }

    private function callback(?int $id, array $callback): void
    {
        $chat = $callback['message']['chat'] ?? [];
        $chatId = (string) ($chat['id'] ?? '');
        $messageId = (int) ($callback['message']['message_id'] ?? 0);
        $valid = ($chat['type'] ?? '') === 'private' && $chatId !== '' && $messageId > 0
            && (string) ($callback['from']['id'] ?? '') === $chatId
            && preg_match('/^tx:(\d{1,12}):(\d{1,8}):([a-z_]+):(\d{1,19})$/D', $callback['data'] ?? '', $parts);
        $connection = $valid ? $this->repository->byChat($id, $chatId) : null;
        $answer = ['callback_query_id' => $callback['id'] ?? ''];
        try {
            $view = $connection ? (new TelegramDraft($connection, (int) $parts[1], $this->repository))
                ->act((int) $parts[2], $parts[3], (int) $parts[4]) : null;
            if (! $view) {
                $answer['text'] = 'Bản nháp đã xử lý, hết hạn hoặc không hợp lệ.';
            }
        } catch (\Throwable $exception) {
            Log::warning('Telegram draft failed', ['exception' => $exception::class]);
            $answer['text'] = 'Không xử lý được. Hãy thử lại.';
            $view = null;
        }
        $this->client->telegramPost('answerCallbackQuery', $answer);
        if ($view && ! $this->client->telegramPost('editMessageText', ['chat_id' => $chatId, 'message_id' => $messageId] + $view)) {
            $this->client->telegramPost('sendMessage', ['chat_id' => $chatId] + $view);
        }

    }

    private function message(?int $id, mixed $message): void
    {
        if (! is_array($message) || ($message['chat']['type'] ?? '') !== 'private') {
            return;
        }
        $chatId = (string) ($message['chat']['id'] ?? '');
        $text = trim((string) ($message['text'] ?? ''));
        if ($chatId === '' || $text === '' || in_array($text, ['/help', '/start'], true)) {
            $this->client->sendMessage($chatId, self::HELP);

            return;
        }

        if (preg_match('/^\/start(?:@\w+)?\s+([A-Z0-9]{10})$/i', $text, $match)) {

            $connection = $this->repository->byCode($id, Str::upper($match[1]));
            if (! $connection) {
                $this->client->sendMessage($chatId, 'Mã liên kết không hợp lệ hoặc đã hết hạn. Hãy tạo mã mới trong Cài đặt của ứng dụng.');

                return;
            }

            $alreadyLinked = $this->repository->chatTaken($chatId, $connection->user_id);
            if ($alreadyLinked) {
                $this->client->sendMessage($chatId, 'Tài khoản Telegram này đã được liên kết với một tài khoản ứng dụng khác.');

                return;
            }

            $linked = $this->repository->claim($connection, $chatId);
            $this->client->sendMessage($chatId, $linked ? "Đã liên kết thành công.\n".self::HELP : 'Mã đã được sử dụng.');

            return;
        }

        $connection = $this->repository->byChat($id, $chatId);
        if (! $connection) {
            $this->client->sendMessage($chatId, 'Hãy liên kết bot từ mục Cài đặt trong ứng dụng trước khi nhập giao dịch.');

            return;
        }

        $wallets = $this->repository->wallets($connection->user_id);
        $parsed = $this->parser->parse($text, $wallets);
        if (! $parsed) {
            $this->client->sendMessage($chatId, 'Chưa đọc được giao dịch. Gửi theo dạng: chi 50k cà phê hoặc thu 2tr lương.');

            return;
        }
        $draft = new TelegramDraft($connection, (int) ($message['message_id'] ?? 0), $this->repository);
        $view = $draft->start($parsed);
        if ($view) {
            $this->client->telegramPost('sendMessage', ['chat_id' => $chatId] + $view);
        }

    }
}
