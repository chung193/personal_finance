<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Application\Services\WalletBalanceLedger;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\TelegramConnection;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TelegramController extends BaseController
{
    public function settings(Request $request): JsonResponse
    {
        $connection = TelegramConnection::query()->firstOrCreate(['user_id' => $request->user()->id]);

        return $this->successResponse([
            'connected' => filled($connection->chat_id),
            'wallet_id' => $connection->wallet_id,
            'expense_category_id' => $connection->expense_category_id,
            'income_category_id' => $connection->income_category_id,
            'bot_username' => config('services.telegram.username'),
            'configured' => filled(config('services.telegram.token'))
                && filled(config('services.telegram.username'))
                && filled(config('services.telegram.webhook_secret')),
        ]);
    }

    public function saveSettings(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->id;
        $validated = $request->validate([
            'wallet_id' => ['required', 'integer', Rule::exists('wallets', 'id')->where(fn ($query) => $query->where('user_id', $userId)->whereNull('family_id')->where('archived', false))],
            'expense_category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where(fn ($query) => $query->where('user_id', $userId)->where('type', 'expense'))],
            'income_category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where(fn ($query) => $query->where('user_id', $userId)->where('type', 'income'))],
        ]);
        $connection = TelegramConnection::query()->firstOrCreate(['user_id' => $userId]);
        $connection->fill($validated)->save();

        return $this->successResponse(['saved' => true]);
    }

    public function link(Request $request): JsonResponse
    {
        if (! $this->telegramConfigured()) {
            return $this->errorResponse('Telegram Bot chưa được cấu hình trên máy chủ.', 503);
        }

        $connection = TelegramConnection::query()->firstOrCreate(['user_id' => $request->user()->id]);
        $code = Str::upper(Str::random(10));
        $connection->forceFill(['link_code' => $code, 'link_expires_at' => now()->addMinutes(10)])->save();

        $webhook = rtrim((string) config('app.url'), '/').'/api/v1/integrations/telegram/webhook';
        try {
            $response = Http::timeout(8)->post($this->telegramUrl('setWebhook'), [
                'url' => $webhook,
                'secret_token' => config('services.telegram.webhook_secret'),
                'allowed_updates' => ['message'],
            ]);
        } catch (\Throwable $exception) {
            Log::warning('Telegram webhook registration failed', ['exception' => $exception::class]);
            return $this->errorResponse('Không kết nối được Telegram. Hãy thử lại sau.', 503);
        }
        if (! $response->successful() || ! $response->json('ok')) {
            Log::warning('Telegram webhook registration failed', ['status' => $response->status()]);
            return $this->errorResponse('Không đăng ký được webhook. Hãy kiểm tra APP_URL phải là HTTPS truy cập công khai.', 503);
        }

        $username = ltrim((string) config('services.telegram.username'), '@');
        return $this->successResponse([
            'code' => $code,
            'start_url' => "https://t.me/{$username}?start={$code}",
            'expires_in_minutes' => 10,
        ]);
    }

    public function disconnect(Request $request): JsonResponse
    {
        TelegramConnection::query()->where('user_id', $request->user()->id)->delete();
        return $this->successResponse(['disconnected' => true]);
    }

    public function webhook(Request $request): JsonResponse
    {
        $secret = (string) config('services.telegram.webhook_secret');
        $provided = (string) $request->header('X-Telegram-Bot-Api-Secret-Token');
        if (! $secret || ! hash_equals($secret, $provided)) {
            return response()->json(['ok' => false], 403);
        }

        $message = $request->input('message');
        if (! is_array($message) || ($message['chat']['type'] ?? '') !== 'private') {
            return response()->json(['ok' => true]);
        }
        $chatId = (string) ($message['chat']['id'] ?? '');
        $text = trim((string) ($message['text'] ?? ''));
        if ($chatId === '' || $text === '') {
            $this->sendMessage($chatId, 'Gửi nội dung dạng: chi 50k cà phê hoặc thu 2tr lương.');
            return response()->json(['ok' => true]);
        }

        if (preg_match('/^\/start(?:@\w+)?\s+([A-Z0-9]{10})\b/i', $text, $match)) {
            $connection = TelegramConnection::query()->where('link_code', Str::upper($match[1]))
                ->where('link_expires_at', '>', now())->first();
            if (! $connection) {
                $this->sendMessage($chatId, 'Mã liên kết không hợp lệ hoặc đã hết hạn. Hãy tạo mã mới trong Cài đặt của ứng dụng.');
                return response()->json(['ok' => true]);
            }
            $alreadyLinked = TelegramConnection::query()->where('chat_id', $chatId)->where('user_id', '!=', $connection->user_id)->exists();
            if ($alreadyLinked) {
                $this->sendMessage($chatId, 'Tài khoản Telegram này đã được liên kết với một tài khoản ứng dụng khác.');
                return response()->json(['ok' => true]);
            }
            $connection->forceFill(['chat_id' => $chatId, 'link_code' => null, 'link_expires_at' => null])->save();
            $this->sendMessage($chatId, "Đã liên kết thành công.\nGửi: chi 50k cà phê\nHoặc: thu 2tr lương");
            return response()->json(['ok' => true]);
        }

        $connection = TelegramConnection::query()->where('chat_id', $chatId)->first();
        if (! $connection) {
            $this->sendMessage($chatId, 'Hãy liên kết bot từ mục Cài đặt trong ứng dụng trước khi nhập giao dịch.');
            return response()->json(['ok' => true]);
        }

        $wallets = Wallet::withoutGlobalScopes()->where('user_id', $connection->user_id)
            ->whereNull('family_id')->where('archived', false)->get(['id', 'name']);
        $parsed = $this->parseTransaction($text, $wallets);
        if (! $parsed) {
            $this->sendMessage($chatId, 'Chưa đọc được giao dịch. Gửi theo dạng: chi 50k cà phê hoặc thu 2tr lương.');
            return response()->json(['ok' => true]);
        }
        $categoryId = $parsed['type'] === 'income' ? $connection->income_category_id : $connection->expense_category_id;
        $wallet = Wallet::withoutGlobalScopes()->where('user_id', $connection->user_id)
            ->whereNull('family_id')->where('archived', false)->find($parsed['wallet_id'] ?? $connection->wallet_id);
        $category = Category::withoutGlobalScopes()->where('user_id', $connection->user_id)
            ->where('type', $parsed['type'])->find($categoryId);
        if (! $wallet || ! $category) {
            $this->sendMessage($chatId, 'Hãy chọn ví cùng danh mục thu và chi mặc định trong Cài đặt trước.');
            return response()->json(['ok' => true]);
        }

        try {
            DB::transaction(function () use ($connection, $wallet, $category, $parsed): void {
                WalletBalanceLedger::lockWallets([$wallet->id]);
                $transaction = Transaction::withoutGlobalScopes()->create([
                    'user_id' => $connection->user_id,
                    'wallet_id' => $wallet->id,
                    'category_id' => $category->id,
                    'amount' => $parsed['amount'],
                    'note' => Str::limit($parsed['note'] ?: 'Telegram', 255, ''),
                    'date' => now()->toDateString(),
                    'status' => Transaction::STATUS_COMPLETED,
                ]);
                WalletBalanceLedger::apply([$transaction]);
            }, 3);
        } catch (\Throwable $exception) {
            Log::warning('Telegram transaction import failed', ['user_id' => $connection->user_id, 'exception' => $exception::class]);
            $this->sendMessage($chatId, 'Không lưu được giao dịch. Kiểm tra ví còn hiệu lực rồi thử lại.');
            return response()->json(['ok' => true]);
        }

        $amount = number_format($parsed['amount'], 0, ',', '.');
        $this->sendMessage($chatId, "Đã lưu {$parsed['type_label']} {$amount} đ · {$category->name} · {$wallet->name}\n{$parsed['note']}");
        return response()->json(['ok' => true]);
    }

    private function parseTransaction(string $text, $wallets = []): ?array
    {
        if (! preg_match('/^\s*(?:(thu|chi|income|expense)\s+)?(\d[\d.,]*)(?:\s*(k|nghìn|ngàn|tr|triệu|m|đ|vnd))?(?:\s+(.+))?\s*$/iu', $text, $matches)) {
            return null;
        }
        $typeToken = mb_strtolower($matches[1] ?? 'chi');
        $type = in_array($typeToken, ['thu', 'income'], true) ? 'income' : 'expense';
        $unit = mb_strtolower($matches[3] ?? '');
        $numberText = $matches[2];
        $amount = in_array($unit, ['k', 'nghìn', 'ngàn', 'm'], true)
            ? (float) str_replace(',', '.', $numberText) * 1000
            : (in_array($unit, ['tr', 'triệu'], true)
                ? (float) str_replace(',', '.', $numberText) * 1000000
                : (float) preg_replace('/\D/', '', $numberText));
        if (! is_finite($amount) || $amount < 1 || $amount > 999999999999 || floor($amount) !== $amount) {
            return null;
        }
        $note = trim((string) ($matches[4] ?? ''));
        $walletId = null;
        $normalize = static fn (string $value): string => mb_strtolower(trim(preg_replace('/[^\pL\pN]+/u', ' ', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value) ?: $value)));
        $normalizedNote = $normalize($note);
        $candidates = collect($wallets)->sortByDesc(fn ($wallet) => mb_strlen($normalize($wallet->name)));
        foreach ($candidates as $candidate) {
            $walletName = $normalize($candidate->name);
            if ($walletName !== '' && ($normalizedNote === $walletName || str_ends_with($normalizedNote, ' '.$walletName))) {
                $walletId = $candidate->id;
                $wordCount = count(preg_split('/\s+/', trim($candidate->name)));
                $noteWords = preg_split('/\s+/', $note);
                $note = trim(implode(' ', array_slice($noteWords, 0, max(0, count($noteWords) - $wordCount))));
                break;
            }
        }

        return [
            'type' => $type,
            'type_label' => $type === 'income' ? 'thu' : 'chi',
            'amount' => (int) $amount,
            'note' => $note,
            'wallet_id' => $walletId,
        ];
    }

    private function telegramConfigured(): bool
    {
        return filled(config('services.telegram.token'))
            && filled(config('services.telegram.username'))
            && filled(config('services.telegram.webhook_secret'));
    }

    private function telegramUrl(string $method): string
    {
        return 'https://api.telegram.org/bot'.config('services.telegram.token').'/'.$method;
    }

    private function sendMessage(string $chatId, string $text): void
    {
        if ($chatId === '' || ! filled(config('services.telegram.token'))) {
            return;
        }
        try {
            Http::timeout(8)->post($this->telegramUrl('sendMessage'), ['chat_id' => $chatId, 'text' => $text]);
        } catch (\Throwable $exception) {
            Log::warning('Telegram reply failed', ['exception' => $exception::class]);
        }
    }
}
