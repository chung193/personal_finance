<?php

namespace App\Application\Services;

use App\Application\DTOs\WalletDTO;
use App\Domain\Entities\WalletEntity;
use App\Domain\Repositories\WalletRepositoryInterface;
use App\Domain\ValueObjects\Email;
use Illuminate\Support\Facades\Hash;

class WalletService
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected WalletRepositoryInterface $walletRepository
    ) {}

    public function create(WalletDTO $dto): WalletEntity
    {
        // 1. Kiểm tra tên ví đã tồn tại chưa qua Repository
        if ($this->walletRepository->findByName($dto->name)) {
            throw new \Exception("Tên ví này đã tồn tại trong hệ thống!");
        }

        // 2. Tạo Value Object cho Icon
        $icon = new Icon($dto->icon);

        // 3. Hash mật khẩu bảo mật
        $hashedPassword = Hash::make($dto->password);

        // 4. Khởi tạo Domain Entity
        $walletEntity = new WalletEntity(
            id: null,
            name: $dto->name,
            icon: $icon,
            amount: $dto->amount,
            include_in_total: $dto->include_in_total
        );

        // 5. Lưu vào Database thông qua Repository
        return $this->walletRepository->save($walletEntity);
    }
}
