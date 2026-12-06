<?php

use Illuminate\Support\Facades\Route;
use App\Presentation\Http\Controllers\Api\AuthController;
use App\Presentation\Http\Controllers\Api\UserController;
use App\Presentation\Http\Controllers\Api\WalletController;
use App\Presentation\Http\Controllers\Api\EventController;
use App\Presentation\Http\Controllers\Api\TransactionController;
use App\Presentation\Http\Controllers\Api\CategoryController;
use App\Presentation\Http\Controllers\Api\BudgetController;
use Illuminate\Support\Facades\DB;

Route::prefix('v1')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('notifications/summary', [\App\Presentation\Http\Controllers\Api\NotificationController::class, 'summary']);
        Route::get('admin/users', [UserController::class, 'index']);
        Route::post('admin/users', [UserController::class, 'store']);
        Route::put('admin/users/{id}', [UserController::class, 'update']);
        Route::delete('admin/users/{id}', [UserController::class, 'destroy']);
        Route::delete('user/data', function (\Illuminate\Http\Request $request) {
            $userId = $request->user()->id;

            DB::transaction(function () use ($userId) {
                \App\Infrastructure\Persistence\Models\Transaction::where('user_id', $userId)->delete();
                \App\Infrastructure\Persistence\Models\Budget::where('user_id', $userId)->delete();
                \App\Infrastructure\Persistence\Models\Event::where('user_id', $userId)->delete();
                \App\Infrastructure\Persistence\Models\Wallet::where('user_id', $userId)->delete();
                \App\Infrastructure\Persistence\Models\Category::where('user_id', $userId)->delete();
            });

            return response()->json(['status' => 'success', 'message' => 'Đã xoá toàn bộ dữ liệu tài chính.']);
        });
        Route::get('budget/categories', [BudgetController::class, 'categories']);
        Route::get('budget', [BudgetController::class, 'index']);
        Route::put('budget', [BudgetController::class, 'replace']);
        Route::post('budget/copy-previous', [BudgetController::class, 'copyPrevious']);
        Route::delete('budget', [BudgetController::class, 'destroyMonth']);
        Route::delete('wallet/bulk', [WalletController::class, 'bulkDestroy']);
        Route::get('wallet/all', [WalletController::class, 'all']);
        Route::apiResource('wallet', WalletController::class)->names('wallet');
        Route::get('event/all', [EventController::class, 'all']);
        Route::apiResource('event', EventController::class)->names('event');
        Route::get('transaction/report', [TransactionController::class, 'report']);
        Route::post('transaction/transfer', [TransactionController::class, 'storeTransfer']);
        Route::put('transaction/transfer/{id}', [TransactionController::class, 'updateTransfer']);
        Route::patch('transaction/{id}/status', [TransactionController::class, 'updateLoanStatus']);
        Route::delete('transaction/bulk', [TransactionController::class, 'bulkDestroy']);
        Route::apiResource('transaction', TransactionController::class)->names('transaction');
        Route::get('category/all', [CategoryController::class, 'all']);
        Route::delete('category/bulk', [CategoryController::class, 'bulkDestroy']);
        Route::apiResource('category', CategoryController::class)->names('category');
    });
});
