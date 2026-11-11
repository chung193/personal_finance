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
        // Helper chung cho các controller con
        return 1; // Trả về ID user hiện tại hoặc mặc định
    }
}
