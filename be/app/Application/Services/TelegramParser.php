<?php

namespace App\Application\Services;

use Illuminate\Support\Str;

class TelegramParser
{
    public function parse(string $text, $wallets = []): ?array
    {
        if (! preg_match('/^\s*(?:(thu|chi|income|expense)\s+)?(\d+(?:[.,]\d+)*)(?:\s*(k|nghìn|ngàn|tr|triệu|m|đồng|đ|vnd))?(?:\s+(.+))?\s*$/iu', $text, $matches)) {
            return null;
        }
        $typeToken = mb_strtolower($matches[1] ?? 'chi');
        $type = in_array($typeToken, ['thu', 'income'], true) ? 'income' : 'expense';
        $unit = mb_strtolower($matches[3] ?? '');
        $numberText = $matches[2];
        $power = match ($unit) {
            'k', 'nghìn', 'ngàn', 'm' => 3,
            'tr', 'triệu' => 6,
            default => 0,
        };
        if ($power === 0) {
            if (! preg_match('/^(?:\d+|\d{1,3}([.,])\d{3}(?:\1\d{3})*)$/', $numberText)) {
                return null;
            }
            $amount = (int) str_replace([',', '.'], '', $numberText);
        } else {
            $parts = preg_split('/[.,]/', $numberText);
            if (count($parts) > 2 || strlen($parts[1] ?? '') > $power) {
                return null;
            }
            $amount = (int) ($parts[0].str_pad($parts[1] ?? '', $power, '0'));
        }
        if ($amount < 1 || $amount > 999999999999) {
            return null;
        }
        $note = trim((string) ($matches[4] ?? ''));
        $walletId = null;
        $normalize = static fn (string $value): string => strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', ' ', Str::ascii($value, 'vi'))));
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
            'amount' => (int) $amount,
            'note' => $note,
            'wallet_id' => $walletId,
        ];
    }
}
