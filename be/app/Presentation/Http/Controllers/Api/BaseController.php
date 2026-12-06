<?php

namespace App\Presentation\Http\Controllers\Api;

use Illuminate\Routing\Controller;
use App\Traits\ApiResponse;
use App\Traits\LoggerTrait;

class BaseController extends Controller
{
    use ApiResponse, LoggerTrait;

    public function __construct()
    {
        // Middleware chung cho các controller con
        // Yêu cầu phải xác thực Sanctum/Auth mới được gọi các API bên dưới
        // $this->middleware('auth:sanctum');
    }

    protected function currentUserId(): int
    {
        $userId = auth()->id();
        abort_unless($userId !== null, 401, 'Vui lòng đăng nhập.');

        return (int) $userId;
    }
}
