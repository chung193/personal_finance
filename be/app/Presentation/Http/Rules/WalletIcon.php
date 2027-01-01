<?php

namespace App\Presentation\Http\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class WalletIcon implements ValidationRule
{
    private const PREFIX = 'data:image/jpeg;base64,';

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! str_starts_with($value, self::PREFIX)) {
            if (mb_strlen($value) > 255 || str_starts_with(strtolower($value), 'data:')) {
                $fail('Biểu tượng ví không hợp lệ.');
            }

            return;
        }

        $bytes = base64_decode(substr($value, strlen(self::PREFIX)), true);
        $size = $bytes ? @getimagesizefromstring($bytes) : false;
        if (! $size || $size[2] !== IMAGETYPE_JPEG || $size[0] !== 96 || $size[1] !== 96
            || ! str_ends_with($bytes, "\xff\xd9") || (function_exists('imagecreatefromstring') && ! @imagecreatefromstring($bytes))) {
            $fail('Ảnh ví phải là ảnh JPEG 96 × 96.');
        }
    }
}
