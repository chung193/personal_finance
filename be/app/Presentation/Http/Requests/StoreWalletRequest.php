<?php

namespace App\Presentation\Http\Requests;

use App\Enums\WalletType;
use App\Presentation\Http\Rules\WalletIcon;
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
            'icon' => ['bail', 'required', 'string', 'max:24000', new WalletIcon],
            'amount' => ['required', 'integer'],
            'include_in_total' => ['boolean'],
            'wallet_type' => ['sometimes', 'required', new EnumRule(WalletType::class)],
            'card_reminder' => ['sometimes', 'nullable', 'array:due,lead,amount', 'required_array_keys:due,lead'],
            'card_reminder.due' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'card_reminder.lead' => ['sometimes', 'required', 'integer', 'between:0,365'],
            'card_reminder.amount' => ['sometimes', 'integer', 'between:0,999999999999'],
            'credit_limit' => ['nullable', 'numeric', 'gt:0', 'max:9999999999999.99'],
        ];
    }
}
