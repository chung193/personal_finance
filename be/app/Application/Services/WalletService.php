<?php

namespace App\Application\Services;

use App\Application\DTOs\WalletDTO;
use App\Domain\Entities\WalletEntity;
use App\Domain\Repositories\WalletRepositoryInterface;
use Illuminate\Support\Facades\Hash;
use App\Domain\Contracts\WalletServiceInterface;
use Illuminate\Http\Request;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class WalletService extends BaseService implements WalletServiceInterface
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected WalletRepositoryInterface $walletRepository
    ) {
        $this->setRepository($walletRepository);
    }

    /**
     * Get all wallets
     */
    public function getWallets(): Collection
    {
        return $this->repository->getFiltered();
    }

    /**
     * Get all wallets
     */
    public function getAllWallets(): Collection
    {
        return $this->repository->all();
    }

    /**
     * Update wallet
     */
    public function updateWallet(int $id, array $data): Model
    {
        try {
            return $this->repository->update($id, $data);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Get filtered wallets with pagination
     */
    public function getFilteredWallets(?Request $request = null, int $perPage = 15): LengthAwarePaginator
    {
        $wallets = $this->repository->paginateFiltered($perPage);
        // Load relationships từ items
        $wallets->each(function ($wallet) {
            $wallet->load('parent');
        });
        return $wallets;
    }

    /**
     * Get wallet by ID
     */
    public function getWalletById(int $id): ?Model
    {
        try {
            return $this->repository->findOrFail($id);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Create wallet
     */
    public function createWallet(array $data): Model
    {
        $data['parent_id'] = $data['parent_id'] ?: null;
        return $this->repository->create($data);
    }

    /**
     * Update category
     */
    public function updateCategory(int $id, array $data): Model
    {
        try {
            return $this->repository->update($id, $data);
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Delete wallet
     */
    public function deleteWallet(int $id): bool
    {
        try {
            $this->repository->delete($id);

            return true;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }


    /**
     * Delete users
     */

    public function deleteWallets(array $ids): int
    {
        try {
            $count = $this->walletRepository->bulkDelete($ids);
            if ($count === 0) {
                abort(404, 'wallets not found');
            }
            return $count;
        } catch (ModelNotFoundException) {
            throw new ModelNotFoundException('Wallet not found');
        }
    }

    /**
     * Get active wallets
     */
    public function getActiveWallets(): Collection
    {
        return $this->walletRepository->getActiveWallets();
    }
}
