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
            'date' => $this->date,
            'amount' => $this->amount,
            'type' => $this->type,
            'wallet_id' => $this->wallet_id,
            'category_id' => $this->category_id,
            'user_id' => $this->user_id,
            'event' => $this->whenLoaded('event', fn($event) => $event === null ? null : [
                'id' => $event->id,
                'name' => $event->name,
                'description' => $event->description,
                'start_date' => $event->start_date,
                'end_date' => $event->end_date,
            ]),
            'wallet' => $this->whenLoaded('wallet', fn($wallet) => $wallet === null ? null : [
                'id' => $wallet->id,
                'name' => $wallet->name,
                'icon' => $wallet->icon,
                'wallet_type' => $wallet->wallet_type,
            ]),
            'category' => $this->whenLoaded('category', fn($category) => $category === null ? null : [
                'id' => $category->id,
                'name' => $category->name,
                'type' => $category->type,
                'icon' => $category->icon,
            ]),
            'user' => $this->whenLoaded('user', fn($user) => $user === null ? null : [
                'id' => $user->id,
                'name' => $user->name,
            ]),
        ];
    }
}
