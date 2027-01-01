<?php

namespace App\Presentation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TelegramLinkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['bot_token' => ['nullable', 'string', 'max:128', 'regex:/^[0-9]{5,20}:[A-Za-z0-9_-]{30,100}$/D']];

    }
}
