<?php

namespace App\Presentation\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'note' => $this->note,
            'amount' => $this->amount,
            'type' => $this->type,
            'wallet_id' => $this->wallet_id,
            'category_id' => $this->category_id,
            'user_id' => $this->user_id,
        ];
    }
}
