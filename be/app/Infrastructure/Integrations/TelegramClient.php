<?php

namespace App\Infrastructure\Integrations;

use App\Domain\Contracts\TelegramClientInterface;
use App\Domain\Exceptions\OperationFailed;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TelegramClient implements TelegramClientInterface
{
    private ?string $personalToken = null;

    public function useToken(?string $token): void
    {
        $this->personalToken = $token;
    }

    public function bot(): ?array
    {
        try {
            return Http::timeout(8)->post($this->telegramUrl('getMe'))->json('result');
        } catch (\Throwable) {
            throw new OperationFailed('Không kết nối được Telegram.', 503);
        }

    }

    public function register(string $webhook, string $secret): void
    {
        try {
            $response = Http::timeout(8)->post($this->telegramUrl('setWebhook'), [
                'url' => $webhook,
                'secret_token' => $secret,
                'allowed_updates' => ['message', 'callback_query'],
            ]);
        } catch (\Throwable $exception) {
            Log::warning('Telegram webhook registration failed', ['exception' => $exception::class]);

            throw new OperationFailed('Không kết nối được Telegram. Hãy thử lại sau.', 503);
        }
        if (! $response->successful() || ! $response->json('ok')) {
            Log::warning('Telegram webhook registration failed', ['status' => $response->status()]);

            throw new OperationFailed('Không đăng ký được webhook. Hãy kiểm tra APP_URL phải là HTTPS truy cập công khai.', 503);
        }

    }

    public function unregister(): void
    {
        try {
            Http::timeout(8)->post($this->telegramUrl('deleteWebhook'));
        } catch (\Throwable) {
            Log::warning('Telegram webhook removal failed');
        }

    }

    private function telegramUrl(string $method): string
    {
        return 'https://api.telegram.org/bot'.($this->personalToken ?? config('services.telegram.token')).'/'.$method;
    }

    public function sendMessage(string $chatId, string $text): void
    {
        if ($chatId === '' || ! filled($this->personalToken ?? config('services.telegram.token'))) {
            return;
        }
        $this->telegramPost('sendMessage', ['chat_id' => $chatId, 'text' => $text]);
    }

    public function telegramPost(string $method, array $payload): bool
    {
        try {
            $response = Http::timeout(8)->post($this->telegramUrl($method), $payload);
            $description = strtolower((string) $response->json('description'));
            $messageUnchanged = str_contains($description, 'message is not modified')
                || str_contains($description, 'message not modified');
            if (($response->successful() && $response->json('ok'))
                || ($method === 'editMessageText' && $messageUnchanged)) {
                return true;
            }
            Log::warning('Telegram reply rejected', ['method' => $method, 'status' => $response->status()]);
        } catch (\Throwable $exception) {
            Log::warning('Telegram reply failed', ['exception' => $exception::class]);
        }

        return false;
    }
}
