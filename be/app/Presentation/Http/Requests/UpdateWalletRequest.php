<?php

namespace App\Presentation\Http\Requests;

use App\Enums\WalletType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum as EnumRule;

class UpdateWalletRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'icon' => ['sometimes', 'required', 'string', 'max:255'],
            'amount' => ['sometimes', 'required', 'integer', 'min:0'],
            'include_in_total' => ['sometimes', 'boolean'],
            'wallet_type' => ['sometimes', 'required', new EnumRule(WalletType::class)],
            'credit_limit' => ['nullable', 'numeric', 'gt:0', 'max:9999999999999.99'],
        ];
    }
}
