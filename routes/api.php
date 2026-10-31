<?php

use Illuminate\Support\Facades\Route;
use App\Presentation\Http\Controllers\Api\AuthController;
use App\Presentation\Http\Controllers\Api\UserController;
use App\Presentation\Http\Controllers\Api\WalletController;
use App\Presentation\Http\Controllers\Api\EventController;
use App\Presentation\Http\Controllers\Api\TransactionController;
use App\Presentation\Http\Controllers\Api\CategoryController;

Route::prefix('v1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::apiResource('wallet', WalletController::class)->only(['index'])->names('wallet');
    Route::apiResource('event', EventController::class)->only(['index'])->names('event');
    Route::apiResource('transaction', TransactionController::class)->only(['index'])->names('transaction');
    Route::apiResource('category', CategoryController::class)->only(['index'])->names('category');
    Route::apiResource('user', UserController::class)->only(['index'])->names('user');
});
