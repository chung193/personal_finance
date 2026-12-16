<?php

namespace App\Presentation\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WalletResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'icon' => $this->icon,
            'wallet_type' => $this->wallet_type,
            'card_reminder' => $this->wallet_type === 'credit_card'
                ? $this->cardReminder?->only(['due', 'lead', 'amount']) : null,
            'credit_limit' => $this->credit_limit,
            'amount' => $this->amount,
            'include_in_total' => $this->include_in_total,
            'user_id' => $this->user_id,
        ];
    }
}
