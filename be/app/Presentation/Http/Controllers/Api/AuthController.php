<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Requests\StoreUserRequest;
use App\Presentation\Http\Requests\LoginRequest;
use App\Presentation\Http\Resources\UserResource;
use App\Application\DTOs\RegisterUserDTO;
use App\Application\Services\RegisterUserService;
use Illuminate\Http\JsonResponse;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;
use App\Infrastructure\Persistence\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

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

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return $this->errorResponse('Email hoặc mật khẩu không chính xác.', 401);
        }

        $token = $user->createToken('web')->plainTextToken;

        return $this->successResponse([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                // Keep sign-in working while an existing database is waiting for the role migration.
                'type' => $user->type?->value ?? 'user',
            ],
        ], 'Đăng nhập thành công!');
    }

    public function forgotPassword(\Illuminate\Http\Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);
        Password::sendResetLink($request->only('email'));

        // Keep the response identical whether or not the address is registered.
        return $this->successResponse(null, 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi.');
    }

    public function resetPassword(\Illuminate\Http\Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $status = Password::reset($credentials, function (User $user, string $password): void {
            $user->forceFill(['password' => Hash::make($password), 'remember_token' => Str::random(60)])->save();
            $user->tokens()->delete();
            event(new PasswordReset($user));
        });

        return $status === Password::PASSWORD_RESET
            ? $this->successResponse(null, 'Mật khẩu đã được cập nhật.')
            : $this->errorResponse('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.', 422);
    }
}
