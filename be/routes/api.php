<?php

use Illuminate\Support\Facades\Route;
use App\Presentation\Http\Controllers\Api\AuthController;
use App\Presentation\Http\Controllers\Api\UserController;
use App\Presentation\Http\Controllers\Api\WalletController;
use App\Presentation\Http\Controllers\Api\EventController;
use App\Presentation\Http\Controllers\Api\TransactionController;
use App\Presentation\Http\Controllers\Api\CategoryController;
use App\Presentation\Http\Controllers\Api\BudgetController;

Route::prefix('v1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('budget/categories', [BudgetController::class, 'categories']);
        Route::get('budget', [BudgetController::class, 'index']);
        Route::put('budget', [BudgetController::class, 'replace']);
        Route::post('budget/copy-previous', [BudgetController::class, 'copyPrevious']);
        Route::delete('budget', [BudgetController::class, 'destroyMonth']);
    });
    Route::delete('wallet/bulk', [WalletController::class, 'bulkDestroy']);
    Route::get('wallet/all', [WalletController::class, 'all']);
    Route::apiResource('wallet', WalletController::class)->names('wallet');
    Route::get('event/all', [EventController::class, 'all']);
    Route::apiResource('event', EventController::class)->names('event');
    Route::get('transaction/report', [TransactionController::class, 'report']);
    Route::post('transaction/transfer', [TransactionController::class, 'storeTransfer'])->middleware('auth:sanctum');
    Route::put('transaction/transfer/{id}', [TransactionController::class, 'updateTransfer'])->middleware('auth:sanctum');
    Route::patch('transaction/{id}/status', [TransactionController::class, 'updateLoanStatus'])->middleware('auth:sanctum');
    Route::delete('transaction/bulk', [TransactionController::class, 'bulkDestroy']);
    Route::apiResource('transaction', TransactionController::class)->names('transaction');
    Route::get('category/all', [CategoryController::class, 'all']);
    Route::delete('category/bulk', [CategoryController::class, 'bulkDestroy']);
    Route::apiResource('category', CategoryController::class)->names('category');
    Route::apiResource('user', UserController::class)->names('user');
});
