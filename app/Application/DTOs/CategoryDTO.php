<?php

namespace App\Application\DTOs;

class CategoryDTO
{
    public function __construct(
        public string $name,
        public string $type,
        public string $icon,
        public int $parent_id,
        public int $user_id,
    ) {}

    public static function fromRequest(array $data): self
    {
        return new self(
            name: $data['name'],
            type: $data['type'],
            icon: $data['icon'],
            parent_id: $data['parent_id'],
            user_id: $data['user_id'],
        );
    }
}
