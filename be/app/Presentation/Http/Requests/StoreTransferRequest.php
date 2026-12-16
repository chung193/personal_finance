<?php

namespace App\Presentation\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTransferRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $userId = $this->user()->getAuthIdentifier();

        return [
            'from_wallet_id' => [
                'required',
                'integer',
                Rule::exists('wallets', 'id')->where('user_id', $userId)->whereNull('family_id')->where('archived', false),
            ],
            'to_wallet_id' => [
                'required',
                'integer',
                'different:from_wallet_id',
                Rule::exists('wallets', 'id')->where('user_id', $userId)->whereNull('family_id')->where('archived', false),
            ],
            'amount' => ['required', 'integer', 'min:1'],
            'date' => ['required', 'date_format:Y-m-d'],
            'note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
