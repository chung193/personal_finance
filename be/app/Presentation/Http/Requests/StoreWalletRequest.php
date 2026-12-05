<?php

namespace App\Presentation\Http\Requests;

use App\Enums\WalletType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum as EnumRule;

class StoreWalletRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:255'],
            'icon' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'integer'],
            'include_in_total' => ['boolean'],
            'user_id' => ['required', 'integer'],
            'wallet_type' => ['sometimes', 'required', new EnumRule(WalletType::class)],
            'credit_limit' => ['nullable', 'numeric', 'gt:0', 'max:9999999999999.99'],
        ];
    }
}
