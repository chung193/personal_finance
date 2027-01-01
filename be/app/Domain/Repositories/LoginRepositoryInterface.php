<?php

namespace App\Domain\Repositories;

use App\Domain\Entities\LoginAccount;

interface LoginRepositoryInterface
{
    public function replacePassword(int $userId, string $passwordHash): void;

    public function byEmail(string $email, bool $lock = false): ?LoginAccount;

    public function byGoogleSubject(string $subject): ?LoginAccount;

    public function linkGoogle(?int $userId, string $subject, array $attributes): LoginAccount;

    public function issueSession(int $userId, string $platform): array;
}
