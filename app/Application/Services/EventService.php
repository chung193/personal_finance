<?php

namespace App\Application\Services;

use App\Application\DTOs\EventDTO;
use App\Domain\Entities\EventEntity;
use App\Domain\Repositories\EventRepositoryInterface;
use App\Domain\ValueObjects\Email;
use Illuminate\Support\Facades\Hash;

class EventService
{
    // Tiêm Interface vào (Dependency Inversion trong SOLID)
    public function __construct(
        protected EventRepositoryInterface $EventRepository
    ) {}

    public function create(EventDTO $dto): EventEntity
    {
        // 1. Kiểm tra email đã tồn tại chưa qua Repository
        if ($this->EventRepository->findByEmail($dto->email)) {
            throw new \Exception("Email này đã được đăng ký hệ thống!");
        }

        // 2. Tạo Value Object cho Email
        $email = new Email($dto->email);

        // 3. Hash mật khẩu bảo mật
        $hashedPassword = Hash::make($dto->password);

        // 4. Khởi tạo Domain Entity
        $EventEntity = new EventEntity(
            id: null,
            name: $dto->name,
            email: $email,
            password: $hashedPassword
        );

        // 5. Lưu vào Database thông qua Repository
        return $this->EventRepository->save($EventEntity);
    }
}
