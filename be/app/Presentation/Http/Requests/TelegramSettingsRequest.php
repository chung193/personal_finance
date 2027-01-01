<?php

namespace App\Presentation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TelegramSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $userId = (int) $this->user()->id;

        return [
            'wallet_id' => ['required', 'integer', Rule::exists('wallets', 'id')->where(fn ($query) => $query->where('user_id', $userId)->whereNull('family_id')->where('archived', false))],
            'expense_category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where(fn ($query) => $query->where('user_id', $userId)->where('type', 'expense'))],
            'income_category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where(fn ($query) => $query->where('user_id', $userId)->where('type', 'income'))],
        ];
    }
}
