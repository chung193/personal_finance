<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Application\Services\WalletBalanceLedger;
use App\Domain\Entities\TelegramConnection;
use App\Domain\Repositories\TelegramRepositoryInterface;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\TelegramConnection as ConnectionModel;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\Wallet;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class EloquentTelegramRepository implements TelegramRepositoryInterface
{
    private function entity(?ConnectionModel $row): ?TelegramConnection
    {
        return $row ? new TelegramConnection(
            $row->id, $row->user_id, $row->wallet_id, $row->expense_category_id,
            $row->income_category_id, $row->bot_id, $row->bot_username,
            filled($row->chat_id), $row->bot_token, $row->link_code,
        ) : null;
    }

    public function settings(int $userId): TelegramConnection
    {
        return $this->entity(ConnectionModel::firstOrCreate(['user_id' => $userId]));
    }

    public function find(int $userId): ?TelegramConnection
    {
        return $this->entity(ConnectionModel::where('user_id', $userId)->first());
    }

    public function save(TelegramConnection $connection, array $values): void
    {
        ConnectionModel::findOrFail($connection->id)->forceFill($values)->save();
    }

    public function remove(TelegramConnection $connection): void
    {
        ConnectionModel::destroy($connection->id);
    }

    public function botTaken(string $botId, int $except): bool
    {
        return ConnectionModel::where('bot_id', $botId)->whereKeyNot($except)->exists();
    }

    public function personal(string $provided): ?TelegramConnection
    {
        return $this->entity(ConnectionModel::where('secret_hash', hash('sha256', $provided))->first());
    }

    private function scoped(?int $id): Builder
    {
        return $id === null ? ConnectionModel::whereNull('bot_id') : ConnectionModel::whereKey($id);
    }

    public function byChat(?int $id, string $chatId): ?TelegramConnection
    {
        return $this->entity($this->scoped($id)->where('chat_id', $chatId)->first());
    }

    public function byCode(?int $id, string $code): ?TelegramConnection
    {
        return $this->entity($this->scoped($id)->where('link_code', $code)->where('link_expires_at', '>', now())->first());
    }

    public function chatTaken(string $chatId, int $userId): bool
    {
        return ConnectionModel::where('chat_id', $chatId)->where('user_id', '!=', $userId)->exists();
    }

    public function claim(TelegramConnection $connection, string $chatId): bool
    {
        return ConnectionModel::whereKey($connection->id)
            ->where('link_code', $connection->linkCode())
            ->where('link_expires_at', '>', now())
            ->whereNull('chat_id')
            ->update(['chat_id' => $chatId, 'link_code' => null, 'link_expires_at' => null]) === 1;
    }

    public function wallets(int $owner): Collection
    {
        return Wallet::withoutGlobalScopes()->where('user_id', $owner)
            ->whereNull('family_id')->where('archived', false)->get(['id', 'name']);
    }

    public function options(int $owner, string $type): array
    {
        return [
            'category' => Category::withoutGlobalScopes()->where('user_id', $owner)->where('type', $type)
                ->orderBy('name')->orderBy('id')->pluck('name', 'id'),
            'event' => Event::withoutGlobalScopes()->where('user_id', $owner)->where('is_completed', false)
                ->orderBy('name')->orderBy('id')->pluck('name', 'id'),
            'wallet' => Wallet::withoutGlobalScopes()->where('user_id', $owner)->whereNull('family_id')
                ->where('archived', false)->orderBy('name')->orderBy('id')->pluck('name', 'id'),
        ];
    }

    public function processed(array $receipt): bool
    {
        return DB::table('telegram_receipts')->where($receipt)->exists();
    }

    public function cancel(array $receipt): void
    {
        DB::table('telegram_receipts')->insertOrIgnore($receipt);
    }

    public function record(int $owner, array $receipt, array $draft): bool
    {
        return DB::transaction(function () use ($owner, $receipt, $draft) {
            if (! DB::table('telegram_receipts')->insertOrIgnore($receipt)) {
                return false;
            }
            WalletBalanceLedger::lockWallets([$draft['wallet']]);
            Wallet::withoutGlobalScopes()->where('user_id', $owner)->whereNull('family_id')
                ->where('archived', false)->findOrFail($draft['wallet']);
            Category::withoutGlobalScopes()->where('user_id', $owner)->where('type', $draft['type'])
                ->lockForUpdate()->findOrFail($draft['category']);
            if ($draft['event']) {
                Event::withoutGlobalScopes()->where('user_id', $owner)->where('is_completed', false)
                    ->lockForUpdate()->findOrFail($draft['event']);
            }
            $transaction = Transaction::withoutGlobalScopes()->create([
                'user_id' => $owner, 'wallet_id' => $draft['wallet'], 'category_id' => $draft['category'],
                'event_id' => $draft['event'], 'amount' => $draft['amount'], 'note' => $draft['note'],
                'date' => $draft['date'], 'status' => Transaction::STATUS_COMPLETED,
            ]);
            WalletBalanceLedger::apply([$transaction]);

            return true;
        }, 3);
    }
}
