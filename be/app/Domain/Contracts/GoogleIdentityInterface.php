<?php

namespace App\Domain\Contracts;

interface GoogleIdentityInterface
{
    public function verify(#[\SensitiveParameter] string $credential, string $clientId): object;
}
