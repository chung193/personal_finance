<?php

namespace App\Application\Services;

use App\Application\DTOs\RegisterUserDTO;
use App\Domain\Entities\UserEntity;
use App\Domain\Repositories\UserRepositoryInterface;
use App\Domain\ValueObjects\Email;
use Illuminate\Support\Facades\Hash;

class RegisterUserService
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected UserRepositoryInterface $userRepository
    ) {}

    public function execute(RegisterUserDTO $dto): UserEntity
    {
        // 1. Kiểm tra email đã tồn tại chưa qua Repository
        if ($this->userRepository->findByEmail($dto->email)) {
            throw new \Exception('Email này đã được đăng ký hệ thống!');
        }

        // 2. Tạo Value Object cho Email
        $email = new Email($dto->email);

        // 3. Hash mật khẩu bảo mật
        $hashedPassword = Hash::make($dto->password);

        // 4. Khởi tạo Domain Entity
        $userEntity = new UserEntity(
            id: null,
            name: $dto->name,
            email: $email,
            password: $hashedPassword
        );

        // 5. Lưu vào Database thông qua Repository
        return $this->userRepository->save($userEntity);
    }
}
