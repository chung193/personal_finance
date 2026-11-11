<?php

namespace App\Application\DTOs;

class EventDTO
{
    public function __construct(
        public string $name,
        public string $user_id,
        public string $description,
        public string $start_date,
        public string $end_date,
        public string $is_completed,
    ) {}

    public static function fromRequest(array $data): self
    {
        return new self(
            name: $data['name'],
            user_id: $data['email'],
            description: $data['password'],
            start_date: $data['start_date'],
            end_date: $data['end_date'],
            is_completed: $data['is_completed']
        );
    }
}
