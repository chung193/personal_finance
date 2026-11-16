<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\WalletEntity;
use Illuminate\Database\Eloquent\Collection;

interface WalletRepositoryInterface extends QueryableRepositoryInterface
{
    /**
     * Return All Wallets
     */
    public function getWallets(): Collection;

    public function getActiveWallets(): Collection;
    public function bulkDelete(array $ids): int;
}
