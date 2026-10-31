<?php

namespace App\Application\Services;

use App\Application\DTOs\TransactionDTO;
use App\Domain\Entities\TransactionEntity;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Domain\ValueObjects\Email;
use Illuminate\Support\Facades\Hash;

class TransactionService
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected TransactionRepositoryInterface $TransactionRepository
    ) {}

    public function create(TransactionDTO $dto): TransactionEntity
    {
        // 1. Kiểm tra email đã tồn tại chưa qua Repository
        if ($this->TransactionRepository->findByEmail($dto->email)) {
            throw new \Exception("Email này đã được đăng ký hệ thống!");
        }

        // 2. Tạo Value Object cho Email
        $email = new Email($dto->email);

        // 3. Hash mật khẩu bảo mật
        $hashedPassword = Hash::make($dto->password);

        // 4. Khởi tạo Domain Entity
        $TransactionEntity = new TransactionEntity(
            id: null,
            name: $dto->name,
            email: $email,
            password: $hashedPassword
        );

        // 5. Lưu vào Database thông qua Repository
        return $this->TransactionRepository->save($TransactionEntity);
    }
}
