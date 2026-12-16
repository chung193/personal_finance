<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Traits\ApiResponse;
use App\Traits\LoggerTrait;
use Illuminate\Routing\Controller;

class BaseController extends Controller
{
    use ApiResponse, LoggerTrait;

    protected function currentUserId(): int
    {
        $userId = auth()->id();
        abort_unless($userId !== null, 401, 'Vui lòng đăng nhập.');

        return (int) $userId;
    }
}
