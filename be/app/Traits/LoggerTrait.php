<?php

namespace App\Traits;

trait LoggerTrait
{
    public function logAction(string $action): void
    {
        // Giả lập hành động ghi log vào hệ thống
        info("Hành động của user: " . $action . " vào lúc " . now());
    }
}
