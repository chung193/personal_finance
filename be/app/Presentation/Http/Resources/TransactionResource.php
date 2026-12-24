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
            'transaction_code' => $this->transaction_code,
            'note' => $this->note,
            'date' => $this->date,
            'amount' => $this->amount,
            'status' => $this->status,
            'loan_type' => $this->loanManagementType(),
            'loan_transaction_id' => $this->loan_transaction_id,
            'remaining_amount' => $this->getRemainingLoanAmount(),
            'type' => $this->type,
            'wallet_id' => $this->wallet_id,
            'related_wallet_id' => $this->related_wallet_id,
            'transaction_subtype' => $this->transaction_subtype,
            'transfer_group_id' => $this->transfer_group_id,
            'transfer_direction' => $this->transfer_direction,
            'category_id' => $this->category_id,
            'user_id' => $this->user_id,
            'event' => $this->whenLoaded('event', fn ($event) => $event === null ? null : [
                'id' => $event->id,
                'name' => $event->name,
                'description' => $event->description,
                'start_date' => $event->start_date,
                'end_date' => $event->end_date,
            ]),
            'wallet' => $this->whenLoaded('wallet', fn ($wallet) => $wallet === null ? null : [
                'id' => $wallet->id,
                'name' => $wallet->name,
                'icon' => $wallet->icon,
                'wallet_type' => $wallet->wallet_type,
            ]),
            'related_wallet' => $this->whenLoaded('relatedWallet', fn ($wallet) => $wallet === null ? null : [
                'id' => $wallet->id,
                'name' => $wallet->name,
                'icon' => $wallet->icon,
                'wallet_type' => $wallet->wallet_type,
            ]),
            'category' => $this->whenLoaded('category', fn ($category) => $category === null ? null : [
                'id' => $category->id,
                'name' => $category->name,
                'type' => $category->type,
                'icon' => $category->icon,
            ]),
            'user' => $this->whenLoaded('user', fn ($user) => $user === null ? null : [
                'id' => $user->id,
                'name' => $user->name,
            ]),
        ];
    }
}
