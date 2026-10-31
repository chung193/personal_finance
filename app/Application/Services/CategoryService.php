<?php

namespace App\Application\Services;

use App\Application\DTOs\CategoryDTO;
use App\Domain\Entities\CategoryEntity;
use App\Domain\Repositories\CategoryRepositoryInterface;
use App\Domain\ValueObjects\Email;
use Illuminate\Support\Facades\Hash;

class CategoryService
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected CategoryRepositoryInterface $CategoryRepository
    ) {}

    public function create(CategoryDTO $dto): CategoryEntity
    {
        // 1. Kiểm tra email đã tồn tại chưa qua Repository
        if ($this->CategoryRepository->findByEmail($dto->email)) {
            throw new \Exception("Email này đã được đăng ký hệ thống!");
        }

        // 2. Tạo Value Object cho Email
        $email = new Email($dto->email);

        // 3. Hash mật khẩu bảo mật
        $hashedPassword = Hash::make($dto->password);

        // 4. Khởi tạo Domain Entity
        $CategoryEntity = new CategoryEntity(
            id: null,
            name: $dto->name,
            email: $email,
            password: $hashedPassword
        );

        // 5. Lưu vào Database thông qua Repository
        return $this->CategoryRepository->save($CategoryEntity);
    }
}
