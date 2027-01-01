<?php

namespace App\Domain\Contracts;

interface LoginServiceInterface
{
    public function sendResetLink(string $email): void;

    public function resetPassword(array $credentials): bool;

    public function login(array $credentials): array;

    public function googleLogin(array $data): array;
}
