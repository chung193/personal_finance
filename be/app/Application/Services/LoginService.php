<?php

namespace App\Application\Services;

use App\Domain\Contracts\GoogleIdentityInterface;
use App\Domain\Contracts\LoginServiceInterface;
use App\Domain\Entities\LoginAccount;
use App\Domain\Exceptions\OperationFailed;
use App\Domain\Repositories\LoginRepositoryInterface;
use Illuminate\Http\Client\HttpClientException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class LoginService implements LoginServiceInterface
{
    public function __construct(private LoginRepositoryInterface $users, private GoogleIdentityInterface $google) {}

    public function sendResetLink(string $email): void
    {
        Password::sendResetLink(['email' => $email]);
    }

    public function resetPassword(array $credentials): bool
    {
        $status = Password::reset($credentials, function ($user, string $password): void {
            $this->users->replacePassword($user->getAuthIdentifier(), Hash::make($password));
        });

        return $status === Password::PASSWORD_RESET;
    }

    public function login(array $credentials): array
    {
        $user = $this->users->byEmail($credentials['email']);
        if (! $user || ! Hash::check($credentials['password'], $user->passwordHash())) {
            throw new OperationFailed('Email hoặc mật khẩu không chính xác.', 401);
        }

        return $this->session($user, $credentials);
    }

    public function googleLogin(array $data): array
    {
        $clientId = config('services.google.client_id');
        if (! filled($clientId)) {
            throw new OperationFailed('Máy chủ chưa cấu hình đăng nhập Google.', 503);
        }
        try {
            $claims = $this->google->verify($data['credential'], $clientId);
        } catch (HttpClientException) {
            throw new OperationFailed('Không kết nối được Google. Vui lòng thử lại.', 503);
        } catch (\UnexpectedValueException|\DomainException|\InvalidArgumentException) {
            throw new OperationFailed('Thông tin đăng nhập Google không hợp lệ hoặc đã hết hạn.', 401);
        }

        return DB::transaction(function () use ($claims, $data) {
            $user = $this->users->byGoogleSubject($claims->sub);
            $user ??= $this->connectGoogle($claims, $data['password'] ?? null);

            return $this->session($user, $data);
        }, 3);
    }

    private function connectGoogle(object $claims, ?string $password): LoginAccount
    {
        $email = strtolower($claims->email);
        $user = $this->users->byEmail($email, true);
        if ($user?->googleLinked) {
            throw new OperationFailed('Email đã liên kết với một tài khoản Google khác.', 422);
        }
        if ($user && ($password === null || ! Hash::check($password, $user->passwordHash()))) {
            throw new OperationFailed('Email đã đăng ký. Nhập đúng mật khẩu ứng dụng để liên kết Google lần đầu.', 409);
        }

        return $this->users->linkGoogle($user?->id, $claims->sub, $user ? [] : [
            'email' => $email,
            'name' => Str::limit(trim($claims->name ?? '') ?: Str::before($email, '@'), 255, ''),
            'password' => Str::random(64),
        ]);
    }

    private function session(LoginAccount $user, array $data): array
    {
        $platform = ($data['platform'] ?? null) === 'android' ? 'android' : 'web';

        return $this->users->issueSession($user->id, $platform) + [
            'token_type' => 'Bearer',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'type' => $user->type,
            ],
        ];
    }
}
