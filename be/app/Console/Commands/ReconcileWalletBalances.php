<?php

namespace App\Console\Commands;

use App\Application\Services\WalletBalanceLedger;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ReconcileWalletBalances extends Command
{
    protected $signature = 'wallet-balances:reconcile';

    protected $description = 'Rebuild cached wallet balance totals from transaction history';

    public function handle(): int
    {
        $walletIds = DB::table('wallets')->orderBy('id')->pluck('id');
        $checked = 0;
        $summaries = 0;

        foreach ($walletIds as $walletId) {
            $summaries += WalletBalanceLedger::reconcileWallet((int) $walletId);
            $checked++;
        }

        $this->info("Reconciled {$summaries} wallet balance summaries across {$checked} wallets.");

        return self::SUCCESS;
    }
}
