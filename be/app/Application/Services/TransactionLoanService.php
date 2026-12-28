<?php

namespace App\Application\Services;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TransactionLoanService
{
    private const RELATIONS = ['event', 'wallet', 'relatedWallet', 'category', 'user'];

    /**
     * @return array{transaction: Transaction, repayment: Transaction|null}
     */
    public function complete(int $id, int $userId): array
    {
        return DB::transaction(function () use ($id, $userId): array {
            $transaction = Transaction::query()
                ->where('user_id', $userId)
                ->with(self::RELATIONS)
                ->lockForUpdate()
                ->findOrFail($id);

            if (! $transaction->isLoanPrincipal()) {
                abort(422, 'Chỉ có thể hoàn thành giao dịch đi vay hoặc cho vay.');
            }

            $repaidAmount = (float) Transaction::query()
                ->where('loan_transaction_id', $transaction->id)
                ->sum('amount');
            $remainingAmount = round((float) $transaction->amount - $repaidAmount, 2);

            if ($remainingAmount <= 0) {
                $transaction->status = Transaction::STATUS_COMPLETED;
                $transaction->save();

                return [
                    'transaction' => $transaction->load(self::RELATIONS),
                    'repayment' => null,
                ];
            }

            [$categoryName, $categoryType, $notePrefix] = match ($transaction->loanManagementType()) {
                Transaction::LOAN_TYPE_BORROWING => ['Đi trả nợ', 'expense', 'Trả nợ'],
                Transaction::LOAN_TYPE_LENDING => ['Thu hồi cho vay', 'income', 'Thu hồi cho vay'],
                default => abort(422, 'Không xác định được loại khoản vay.'),
            };

            $category = Category::query()
                ->where('user_id', $transaction->user_id)
                ->where('name', $categoryName)
                ->where('type', $categoryType)
                ->orderBy('id')
                ->first();

            if (! $category) {
                abort(422, "Không tìm thấy danh mục {$categoryName} để tạo giao dịch hoàn trả.");
            }

            WalletBalanceLedger::lockWallets([$transaction->wallet_id]);
            $repayment = Transaction::query()->create([
                'user_id' => $transaction->user_id,
                'wallet_id' => $transaction->wallet_id,
                'category_id' => $category->id,
                'event_id' => $transaction->event_id,
                'loan_transaction_id' => $transaction->id,
                'transaction_subtype' => Transaction::SUBTYPE_LOAN_PAYMENT,
                'status' => Transaction::STATUS_COMPLETED,
                'date' => now()->toDateString(),
                'amount' => $remainingAmount,
                'note' => Str::limit(sprintf('%s: %s', $notePrefix, (string) $transaction->note), 255, ''),
            ]);
            WalletBalanceLedger::apply([$repayment]);

            $transaction->status = Transaction::STATUS_COMPLETED;
            $transaction->save();

            return [
                'transaction' => $transaction->load(self::RELATIONS),
                'repayment' => $repayment->load(self::RELATIONS),
            ];
        });
    }
}
