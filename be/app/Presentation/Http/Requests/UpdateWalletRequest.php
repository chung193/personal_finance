<?php

namespace App\Presentation\Http\Requests;

class UpdateWalletRequest extends StoreWalletRequest
{
    public function rules(): array
    {
        $rules = parent::rules();
        foreach (['name', 'icon', 'amount', 'include_in_total'] as $field) {
            array_unshift($rules[$field], 'sometimes');
        }

        return $rules;
    }
}
