<?php

namespace App\Domain\Contracts;

use App\Domain\Contracts\BaseServiceInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

interface WalletServiceInterface extends BaseServiceInterface
{
    public function getWallets(): Collection;

    public function getAllWallets(): Collection;

    public function getFilteredWallets(?Request $request = null, int $perPage = 15): LengthAwarePaginator;

    public function getWalletById(int $id): ?Model;

    public function createWallet(array $data): Model;

    public function updateWallet(int $id, array $data): Model;

    public function deleteWallet(int $id): bool;

    public function deleteWallets(array $ids): int;
    public function getActiveWallets(): Collection;
}
