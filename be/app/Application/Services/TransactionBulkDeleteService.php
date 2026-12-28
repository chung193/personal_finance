<?php

namespace App\Application\Services;

use App\Infrastructure\Persistence\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class TransactionBulkDeleteService
{
    public function __construct(
        protected readonly TransactionTransferService $transferService,
    ) {}

    /**
     * @param  array<int, int>  $ids
     * @return Collection<int, int>
     */
    public function delete(array $ids): Collection
    {
        return DB::transaction(function () use ($ids) {
            $selectedRows = Transaction::query()->whereIn('id', $ids)->lockForUpdate()->get();
            $groupIds = $selectedRows
                ->filter(fn (Transaction $transaction) => $transaction->isTransfer() && $transaction->transfer_group_id)
                ->pluck('transfer_group_id')
                ->unique()
                ->values();
            $transferRows = $groupIds->isEmpty()
                ? collect()
                : Transaction::query()->whereIn('transfer_group_id', $groupIds)->lockForUpdate()->get();
            $rowsToDelete = $selectedRows->concat($transferRows)->unique('id')->values();
            $loanTransactionIds = $rowsToDelete
                ->pluck('loan_transaction_id')
                ->filter()
                ->unique()
                ->values();

            foreach ($rowsToDelete
                ->filter(fn (Transaction $transaction) => $transaction->isTransfer() && $transaction->transfer_group_id)
                ->groupBy('transfer_group_id') as $transferGroup
            ) {
                $this->transferService->assertCompleteTransferGroup(
                    $transferGroup,
                    $transferGroup->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_OUT),
                    $transferGroup->firstWhere('transfer_direction', Transaction::TRANSFER_DIRECTION_IN),
                );
                $this->transferService->applyWalletDeltas(
                    (int) $transferGroup->first()->user_id,
                    $this->transferService->getTransferReversalDeltas($transferGroup)
                );
            }

            $deletedIds = $rowsToDelete->pluck('id');
            WalletBalanceLedger::lockWallets($rowsToDelete->pluck('wallet_id'));
            WalletBalanceLedger::apply($rowsToDelete, -1);
            Transaction::query()->whereIn('id', $deletedIds)->delete();
            $this->refreshLoanCompletionStatuses($loanTransactionIds);

            return $deletedIds;
        });
    }

    /** @param iterable<int> $loanTransactionIds */
    private function refreshLoanCompletionStatuses(iterable $loanTransactionIds): void
    {
        foreach ($loanTransactionIds as $loanTransactionId) {
            $loanTransaction = Transaction::query()->lockForUpdate()->find($loanTransactionId);
            if (! $loanTransaction || ! $loanTransaction->isLoanPrincipal()) {
                continue;
            }

            $repaidAmount = (float) $loanTransaction->loanRepayments()->sum('amount');
            $loanTransaction->status = $repaidAmount >= (float) $loanTransaction->amount - 0.01
                ? Transaction::STATUS_COMPLETED
                : Transaction::STATUS_PENDING;
            $loanTransaction->save();
        }
    }
}
