<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Requests\StoreUserRequest;
use App\Presentation\Http\Resources\UserResource;
use App\Application\DTOs\RegisterUserDTO;
use App\Application\Services\RegisterUserService;
use Illuminate\Http\JsonResponse;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;

class AuthController extends Controller
{
    public function register(
        StoreUserRequest $request,
        RegisterUserService $service
    ): JsonResponse {
        try {
            // 1. Chuyển request thành DTO
            $dto = RegisterUserDTO::fromRequest($request->validated());

            // 2. Gọi Service xử lý logic
            $userEntity = $service->execute($dto);

            // 3. Trả về kết quả qua ApiResponse Trait kết hợp API Resource
            return $this->successResponse(
                new UserResource($userEntity),
                'Đăng ký tài khoản thành công!',
                201
            );
        } catch (\Exception $e) {
            return $this->errorResponse($e->getMessage(), 400);
        }
    }
}
