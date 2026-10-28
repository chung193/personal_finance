<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Requests\StoreUserRequest;
use App\Presentation\Http\Resources\UserResource;
use App\Application\DTOs\UserDTO;
use App\Application\Services\UserService;
use Illuminate\Http\JsonResponse;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;

class UserController extends Controller
{
    public function create(
        StoreUserRequest $request,
        UserService $service
    ): JsonResponse {
        try {
            // 1. Chuyển request thành DTO
            $dto = UserDTO::fromRequest($request->validated());

            // 2. Gọi Service xử lý logic
            $userEntity = $service->create($dto);

            // 3. Trả về kết quả qua ApiResponse Trait kết hợp API Resource
            return $this->success(
                new UserResource($userEntity),
                'Đăng ký tài khoản thành công!',
                201
            );
        } catch (\Exception $e) {
            return $this->error($e->getMessage(), 400);
        }
    }
}
