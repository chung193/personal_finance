<?php

namespace App\Application\Services;

use App\Domain\Contracts\TelegramClientInterface;
use App\Domain\Contracts\TelegramServiceInterface;
use App\Domain\Exceptions\OperationFailed;
use App\Domain\Repositories\TelegramRepositoryInterface;
use Illuminate\Support\Str;

class TelegramService implements TelegramServiceInterface
{
    public function __construct(private TelegramRepositoryInterface $repository, private TelegramClientInterface $client) {}

    public function settings(int $userId): array
    {
        $connection = $this->repository->settings($userId);

        return [
            'connected' => $connection->connected,
            'wallet_id' => $connection->wallet_id,
            'expense_category_id' => $connection->expense_category_id,
            'income_category_id' => $connection->income_category_id,
            'bot_username' => $connection->bot_username ?? config('services.telegram.username'),
            'personal' => filled($connection->bot_id),
            'shared_configured' => $this->telegramConfigured(),
            'https_ready' => $this->httpsReady(),
            'configured' => $this->telegramConfigured() || filled($connection->bot_id),
        ];
    }

    public function saveSettings(int $userId, array $values): void
    {
        $this->repository->save($this->repository->settings($userId), $values);
    }

    public function link(int $userId, ?string $token): array
    {
        if (! $this->httpsReady()) {
            throw new OperationFailed('Máy chủ cần APP_URL là địa chỉ HTTPS công khai của API.', 503);
        }

        $connection = $this->repository->settings($userId);
        if ($connection->connected || ! $connection->wallet_id || ! $connection->expense_category_id || ! $connection->income_category_id) {
            throw new OperationFailed('Hãy ngắt liên kết cũ và lưu ví, danh mục thu chi trước.', 422);
        }
        $token = $token ?: $connection->botToken();
        $secret = config('services.telegram.webhook_secret');
        $username = ltrim((string) config('services.telegram.username'), '@');
        $personal = [];
        $this->client->useToken($token);
        if ($token) {
            $botId = Str::before($token, ':');
            if ($botId === Str::before((string) config('services.telegram.token'), ':')
                || ($connection->bot_id && $connection->bot_id !== $botId)
                || $this->repository->botTaken($botId, $connection->id)) {
                throw new OperationFailed('Bot đã được sử dụng. Hãy ngắt liên kết cũ hoặc tạo bot riêng mới.', 422);
            }

            $bot = $this->client->bot();
            if (! ($bot['is_bot'] ?? false) || (string) ($bot['id'] ?? '') !== $botId || empty($bot['username'])) {
                throw new OperationFailed('Token không hợp lệ. Kiểm tra lại với @BotFather.', 422);
            }
            $username = $bot['username'];
            $secret = Str::random(48);
            $personal = ['bot_id' => $botId, 'bot_username' => $username, 'bot_token' => $token, 'secret_hash' => hash('sha256', $secret)];
        } elseif (! $this->telegramConfigured()) {
            throw new OperationFailed('Hãy nhập token bot riêng từ @BotFather.', 422);
        }

        $webhook = rtrim((string) config('app.url'), '/').'/api/v1/integrations/telegram/webhook';

        $this->client->register($webhook, $secret);
        $code = Str::upper(Str::random(10));
        $this->repository->save($connection, $personal + ['link_code' => $code, 'link_expires_at' => now()->addMinutes(10)]);

        return [
            'personal' => filled($token),
            'bot_username' => $username,
            'code' => $code,
            'start_url' => "https://t.me/{$username}?start={$code}",
            'expires_in_minutes' => 10,
        ];
    }

    public function disconnect(int $userId): void
    {
        $connection = $this->repository->find($userId);
        if (! $connection) {
            return;
        }
        if ($connection->bot_id) {
            $this->client->useToken($connection->botToken());
            $this->client->unregister();
        }
        $this->repository->remove($connection);
    }

    private function httpsReady(): bool
    {
        $url = (string) config('app.url');

        return filter_var($url, FILTER_VALIDATE_URL) && parse_url($url, PHP_URL_SCHEME) === 'https'
            && ! in_array(parse_url($url, PHP_URL_HOST), ['localhost', '127.0.0.1', '[::1]'], true);
    }

    private function telegramConfigured(): bool
    {
        return filled(config('services.telegram.token'))
            && filled(config('services.telegram.username'))
            && filled(config('services.telegram.webhook_secret'));
    }
}
