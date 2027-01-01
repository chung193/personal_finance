<?php

namespace App\Application\Services;

use App\Domain\Entities\TelegramConnection;
use App\Domain\Repositories\TelegramRepositoryInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class TelegramDraft
{
    private const LABELS = ['category' => 'Danh mục', 'event' => 'Sự kiện', 'wallet' => 'Ví'];

    private const PAGE_SIZE = 7;

    private readonly string $key;

    public function __construct(private TelegramConnection $connection, private int $messageId, private TelegramRepositoryInterface $repository)
    {
        $this->key = "telegram:draft:{$connection->id}:{$messageId}";
    }

    private function receipt(): array
    {
        return ['connection_id' => $this->connection->id, 'message_id' => $this->messageId];
    }

    private function options(string $type): array
    {
        return $this->repository->options($this->connection->user_id, $type);
    }

    private function matchName(Collection $options, string $note): ?int
    {
        $fold = static fn (string $value) => trim(preg_replace('/[^a-z0-9]+/', ' ', strtolower(Str::ascii($value, 'vi'))));
        $phrase = ' '.$fold($note).' ';
        $matches = $options->map($fold)->filter(fn ($name) => $name !== '' && str_contains($phrase, " $name "))
            ->sortByDesc(fn ($name) => strlen($name));
        $first = $matches->first();

        return $first && $matches->filter(fn ($name) => strlen($name) === strlen($first))->count() === 1
            ? (int) $matches->keys()->first() : null;
    }

    private function defaultCategory(string $type): ?int
    {
        return $type === 'income' ? $this->connection->income_category_id : $this->connection->expense_category_id;
    }

    public function start(array $parsed): ?array
    {
        if ($this->messageId < 1 || $this->repository->processed($this->receipt())) {
            return null;
        }
        $options = $this->options($parsed['type']);
        $draft = [
            'type' => $parsed['type'], 'amount' => $parsed['amount'],
            'note' => Str::limit($parsed['note'] ?: 'Telegram', 255, ''),
            'date' => now('Asia/Ho_Chi_Minh')->toDateString(),
            'wallet' => $parsed['wallet_id'] ?? $this->connection->wallet_id,
            'category' => $this->matchName($options['category'], $parsed['note']) ?? $this->defaultCategory($parsed['type']),
            'event' => $this->matchName($options['event'], $parsed['note']),
            'revision' => 1,
        ];
        if (! Cache::add($this->key, $draft, now()->addMinutes(15))) {
            return null;
        }

        return $this->render($draft, $options);
    }

    public function act(int $revision, string $action, int $value): ?array
    {
        return Cache::lock($this->key.':lock', 15)->block(3, function () use ($revision, $action, $value) {
            $draft = Cache::get($this->key);
            if (! $draft || $this->repository->processed($this->receipt())) {
                return null;
            }
            $options = $this->options($draft['type']);
            if ($revision !== $draft['revision']) {
                return $this->render($draft, $options);
            }
            if ($action === 'cancel') {
                $this->repository->cancel($this->receipt());
                Cache::forget($this->key);

                return ['text' => 'Đã hủy. Không ghi giao dịch.', 'reply_markup' => ['inline_keyboard' => []]];
            }
            if ($action === 'save') {
                if (! $options['wallet']->has($draft['wallet']) || ! $options['category']->has($draft['category'])
                    || ($draft['event'] && ! $options['event']->has($draft['event']))) {
                    return $this->render($draft, $options, warning: 'Hãy chọn lại mục còn thiếu hoặc đã hết hiệu lực.');
                }
                if (! $this->repository->record($this->connection->user_id, $this->receipt(), $draft)) {
                    return null;
                }
                Cache::forget($this->key);

                return ['text' => "Đã lưu giao dịch\n".$this->summary($draft, $options), 'reply_markup' => ['inline_keyboard' => []]];
            }
            if (isset(self::LABELS[$action])) {
                return $this->render($draft, $options, $action, $value);
            }
            if (in_array($action, ['income', 'expense'], true) && $draft['type'] !== $action) {
                $draft['type'] = $action;
                $options = $this->options($action);
                $draft['category'] = $this->matchName($options['category'], $draft['note']) ?? $this->defaultCategory($action);
            } elseif (str_starts_with($action, 'pick_')) {
                $field = substr($action, 5);
                if (! isset($options[$field]) || (! $options[$field]->has($value) && ! ($field === 'event' && $value === 0))) {
                    return $this->render($draft, $options, warning: 'Lựa chọn không hợp lệ. Hãy chọn lại.');
                }
                $draft[$field] = $value ?: null;
            } else {
                return $this->render($draft, $options);
            }
            $draft['revision']++;
            Cache::put($this->key, $draft, now()->addMinutes(15));

            return $this->render($draft, $options);
        });
    }

    private function summary(array $draft, array $options): string
    {
        $type = $draft['type'] === 'income' ? 'Thu' : 'Chi';
        $amount = number_format($draft['amount'], 0, ',', '.');
        $lines = ["$type $amount đ · {$draft['date']}", $draft['note']];
        foreach (self::LABELS as $field => $label) {
            $name = $field === 'event' && ! $draft[$field] ? 'Không có' : $options[$field]->get($draft[$field], 'Cần chọn lại');
            $lines[] = "$label: $name";
        }

        return implode("\n", $lines);
    }

    private function render(array $draft, array $options, ?string $menu = null, int $page = 0, string $warning = ''): array
    {
        $button = fn (string $text, string $action, int $value = 0) => [
            'text' => Str::limit($text, 55), 'callback_data' => "tx:{$this->messageId}:{$draft['revision']}:$action:$value",
        ];
        $text = "Bản nháp · Chưa lưu\n".$this->summary($draft, $options);
        $rows = [];
        if ($menu) {
            $items = $options[$menu];
            $page = min($page, max(0, (int) ceil($items->count() / self::PAGE_SIZE) - 1));
            $text .= "\n\nChọn ".mb_strtolower(self::LABELS[$menu]).':';
            if ($items->isEmpty()) {
                $text .= $menu === 'event' ? ' Không có sự kiện đang mở.' : ' Chưa có lựa chọn. Hãy thêm trong ứng dụng.';
            }
            if ($menu === 'event') {
                $rows[] = [$button('Không gắn sự kiện', 'pick_event')];
            }
            foreach ($items->slice($page * self::PAGE_SIZE, self::PAGE_SIZE) as $id => $name) {
                $rows[] = [$button(($draft[$menu] == $id ? '✓ ' : '').$name, 'pick_'.$menu, $id)];
            }
            $nav = [];
            if ($page > 0) {
                $nav[] = $button('‹ Trước', $menu, $page - 1);
            }
            if (($page + 1) * self::PAGE_SIZE < $items->count()) {
                $nav[] = $button('Sau ›', $menu, $page + 1);
            }
            $rows[] = [...$nav, $button('Quay lại', 'back')];
        } else {
            $text .= "\n\n".($warning ?: 'Chọn mục cần đổi rồi bấm Lưu. Bản nháp hết hạn sau 15 phút.');
            $rows[] = [$button(($draft['type'] === 'expense' ? '✓ ' : '').'Chi', 'expense'), $button(($draft['type'] === 'income' ? '✓ ' : '').'Thu', 'income')];
            $rows[] = [$button('Danh mục', 'category'), $button('Sự kiện', 'event'), $button('Ví', 'wallet')];
            $rows[] = [$button('Lưu', 'save'), $button('Hủy', 'cancel')];
        }

        return ['text' => $text, 'reply_markup' => ['inline_keyboard' => $rows]];
    }
}
