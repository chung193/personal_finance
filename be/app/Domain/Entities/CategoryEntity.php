<?php

namespace App\Domain\Entities;

use App\Enums\CategoryType;

class CategoryEntity
{
    public function __construct(
        public readonly ?int $id,
        public readonly string $name,
        public readonly CategoryType $type,
        public readonly string $icon,
        public readonly int $parent_id,
        public readonly int $user_id
    ) {}
}
