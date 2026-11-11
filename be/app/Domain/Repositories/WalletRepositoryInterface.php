<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\WalletEntity;

interface WalletRepositoryInterface
{
    public function save(WalletEntity $wallet): WalletEntity;
    public function findByName(string $name): ?WalletEntity;
}
