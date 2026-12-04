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
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::delete('wallet/bulk', [WalletController::class, 'bulkDestroy']);
    Route::get('wallet/all', [WalletController::class, 'all']);
    Route::apiResource('wallet', WalletController::class)->names('wallet');
    Route::get('event/all', [EventController::class, 'all']);
    Route::apiResource('event', EventController::class)->names('event');
    Route::apiResource('transaction', TransactionController::class)->names('transaction');
    Route::get('category/all', [CategoryController::class, 'all']);
    Route::delete('category/bulk', [CategoryController::class, 'bulkDestroy']);
    Route::apiResource('category', CategoryController::class)->names('category');
    Route::apiResource('user', UserController::class)->names('user');
});
