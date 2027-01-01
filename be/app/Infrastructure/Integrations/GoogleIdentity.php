<?php

namespace App\Infrastructure\Integrations;

use App\Domain\Contracts\GoogleIdentityInterface;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use UnexpectedValueException;

class GoogleIdentity implements GoogleIdentityInterface
{
    public function verify(#[\SensitiveParameter] string $credential, string $clientId): object
    {
        $certificates = Cache::remember('google:oauth2:certificates', 900, function () {
            return Http::timeout(6)->get('https://www.googleapis.com/oauth2/v1/certs')->throw()->json();
        });
        $keys = array_map(static fn (string $pem) => new Key($pem, 'RS256'), $certificates);
        $claims = JWT::decode($credential, $keys);
        if (! in_array($claims->iss ?? '', ['https://accounts.google.com', 'accounts.google.com'], true)
            || ($claims->aud ?? null) !== $clientId
            || ! is_numeric($claims->exp ?? null) || $claims->exp <= time()
            || ! is_string($claims->sub ?? null) || ! preg_match('/^\d{1,255}$/D', $claims->sub)
            || ($claims->email_verified ?? false) !== true
            || ! filter_var($claims->email ?? '', FILTER_VALIDATE_EMAIL)) {
            throw new UnexpectedValueException('Invalid Google identity');
        }

        return $claims;
    }
}
