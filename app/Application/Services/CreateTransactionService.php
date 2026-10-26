<?php

namespace App\Application\Services;

use App\Application\DTOs\CreateTransactionDTO;
use App\Domain\Entities\TransactionEntity;
use App\Domain\Repositories\TransactionRepositoryInterface;
use App\Domain\ValueObjects\Money;

class CreateTransactionService
{
    // Tiêm Interface vào đây (Đảo ngược phụ thuộc - DIP trong SOLID)
    public function __construct(
        protected TransactionRepositoryInterface $transactionRepository
    ) {}

    public function execute(CreateTransactionDTO $dto): TransactionEntity
    {
        // Tạo Value Object kiểm tra tính hợp lệ của tiền
        $money = new Money($dto->amount);

        // Khởi tạo Entity nghiệp vụ
        $transaction = new TransactionEntity(
            userId: $dto->userId,
            walletId: $dto->walletId,
            money: $money,
            description: $dto->description,
            type: $dto->type
        );

        // Gọi Repository để lưu trữ
        $this->transactionRepository->save($transaction);

        return $transaction;
    }
}
