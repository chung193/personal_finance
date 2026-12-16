<?php

namespace App\Presentation\Http\Requests;

use App\Presentation\Http\Rules\TransactionWallet;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTransactionRequest extends FormRequest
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
        $userId = $this->user()->getAuthIdentifier();

        return [
            'wallet_id' => ['bail', 'required', 'integer', new TransactionWallet($userId, $this->input('date'))],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where('user_id', $userId)],
            'event_id' => ['nullable', 'integer', Rule::exists('events', 'id')->where('user_id', $userId)],
            'amount' => 'required|integer|min:1',
            'note' => 'nullable|string|max:255',
            'name' => 'required',
            'date' => 'required|date_format:Y-m-d',
        ];
    }
}
