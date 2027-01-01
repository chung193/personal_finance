<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Application\DTOs\RegisterUserDTO;
use App\Application\Services\RegisterUserService;
use App\Domain\Contracts\LoginServiceInterface;
use App\Domain\Exceptions\OperationFailed;
use App\Presentation\Http\Requests\ForgotPasswordRequest;
use App\Presentation\Http\Requests\GoogleLoginRequest;
use App\Presentation\Http\Requests\LoginRequest;
use App\Presentation\Http\Requests\ResetPasswordRequest;
use App\Presentation\Http\Requests\StoreUserRequest;
use App\Presentation\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;

class AuthController extends BaseController
{
    public function register(
        StoreUserRequest $request,
        RegisterUserService $service
    ): JsonResponse {
        try {
            $dto = RegisterUserDTO::fromRequest($request->validated());

            $userEntity = $service->execute($dto);

            return $this->successResponse(
                new UserResource($userEntity),
                'Đăng ký tài khoản thành công!',
                201
            );
        } catch (\Exception $e) {
            return $this->errorResponse($e->getMessage(), 400);
        }
    }

    public function login(LoginRequest $request, LoginServiceInterface $service): JsonResponse
    {
        return $this->signIn(fn () => $service->login($request->validated()));
    }

    public function googleConfig(): JsonResponse
    {
        return $this->successResponse(['client_id' => config('services.google.client_id')]);
    }

    public function googleLogin(GoogleLoginRequest $request, LoginServiceInterface $service): JsonResponse
    {
        return $this->signIn(fn () => $service->googleLogin($request->validated()));
    }

    private function signIn(callable $login): JsonResponse
    {
        try {
            return $this->successResponse($login(), 'Đăng nhập thành công!');
        } catch (OperationFailed $error) {
            return $this->errorResponse($error->getMessage(), $error->getCode());
        }
    }

    public function forgotPassword(ForgotPasswordRequest $request, LoginServiceInterface $service): JsonResponse
    {
        $service->sendResetLink($request->validated('email'));

        // Keep the response identical whether or not the address is registered.
        return $this->successResponse(null, 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi.');
    }

    public function resetPassword(ResetPasswordRequest $request, LoginServiceInterface $service): JsonResponse
    {
        return $service->resetPassword($request->validated())
            ? $this->successResponse(null, 'Mật khẩu đã được cập nhật.')
            : $this->errorResponse('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.', 422);
    }
}
