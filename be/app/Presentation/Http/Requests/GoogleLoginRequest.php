<?php

namespace App\Presentation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GoogleLoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['credential' => ['required', 'string', 'max:8192'], 'password' => ['nullable', 'string', 'max:1024'], 'platform' => ['sometimes', 'in:web,android']];
    }
}
