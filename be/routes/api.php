<?php

use App\Application\Services\WalletBalanceLedger;
use App\Infrastructure\Persistence\Models\Budget;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Event;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Infrastructure\Persistence\Models\Wallet;
use App\Presentation\Http\Controllers\Api\AuthController;
use App\Presentation\Http\Controllers\Api\BudgetController;
use App\Presentation\Http\Controllers\Api\CategoryController;
use App\Presentation\Http\Controllers\Api\EventController;
use App\Presentation\Http\Controllers\Api\FamilyController;
use App\Presentation\Http\Controllers\Api\NotificationController;
use App\Presentation\Http\Controllers\Api\SubscriptionController;
use App\Presentation\Http\Controllers\Api\TelegramController;
use App\Presentation\Http\Controllers\Api\TransactionController;
use App\Presentation\Http\Controllers\Api\UserController;
use App\Presentation\Http\Controllers\Api\WalletController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('integrations/telegram/webhook', [TelegramController::class, 'webhook'])->middleware('throttle:120,1');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::get('/login/google', [AuthController::class, 'googleConfig'])->middleware('throttle:60,1');
    Route::post('/login/google', [AuthController::class, 'googleLogin'])->middleware('throttle:5,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('integrations/telegram', [TelegramController::class, 'settings']);
        Route::post('integrations/telegram', [TelegramController::class, 'saveSettings']);
        Route::post('integrations/telegram/link', [TelegramController::class, 'link'])->middleware('throttle:5,1');
        Route::delete('integrations/telegram', [TelegramController::class, 'disconnect']);
        Route::get('families', [FamilyController::class, 'index']);
        Route::post('families', [FamilyController::class, 'store']);
        Route::post('families/join', [FamilyController::class, 'join'])->middleware('throttle:10,1');
        Route::get('families/{family}', [FamilyController::class, 'show'])->whereNumber('family');
        Route::get('families/wallets', [FamilyController::class, 'wallets']);
        Route::post('families/{family}/wallets', [FamilyController::class, 'createWallet'])->whereNumber('family');
        Route::match(['put', 'delete'], 'families/{family}/wallets/{wallet}', [FamilyController::class, 'share'])->whereNumber(['family', 'wallet']);
        Route::delete('families/{family}', [FamilyController::class, 'dissolve'])->whereNumber('family');
        Route::get('subscriptions', [SubscriptionController::class, 'index']);
        Route::post('subscriptions', [SubscriptionController::class, 'save']);
        Route::put('subscriptions/{id}', [SubscriptionController::class, 'save']);
        Route::post('subscriptions/{id}/paid', [SubscriptionController::class, 'paid']);
        Route::delete('subscriptions/{id}', [SubscriptionController::class, 'destroy']);
        Route::post('push-device', function (Request $request) {
            $token = $request->validate(['token' => 'required|string|min:20|max:4096'])['token'];
            DB::table('push_devices')->upsert([[
                'fingerprint' => hash('sha256', $token),
                'user_id' => $request->user()->id,
                'token' => encrypt($token),
                'updated_at' => now(),
            ]], ['fingerprint'], ['user_id', 'token', 'updated_at']);

            return response()->noContent();
        })->middleware('throttle:20,1');
        Route::get('notifications/summary', [NotificationController::class, 'summary']);
        Route::get('admin/users', [UserController::class, 'index']);
        Route::post('admin/users', [UserController::class, 'store']);
        Route::put('admin/users/{id}', [UserController::class, 'update']);
        Route::delete('admin/users/{id}', [UserController::class, 'destroy']);
        Route::delete('user/data', function (Request $request) {
            $userId = $request->user()->id;

            DB::transaction(function () use ($userId) {
                $transactions = Transaction::query()->where('user_id', $userId)->get();
                WalletBalanceLedger::lockWallets($transactions->pluck('wallet_id'));
                WalletBalanceLedger::apply($transactions, -1);
                DB::table('subscriptions')->where('user_id', $userId)->delete();
                DB::table('family_entries')->where('user_id', $userId)->delete();
                Transaction::where('user_id', $userId)->delete();
                Budget::where('user_id', $userId)->delete();
                Event::where('user_id', $userId)->delete();
                Wallet::where('user_id', $userId)->delete();
                Category::where('user_id', $userId)->delete();
            });

            return response()->json(['status' => 'success', 'message' => 'Đã xoá toàn bộ dữ liệu tài chính.']);
        });
        Route::get('budget/categories', [BudgetController::class, 'categories']);
        Route::get('budget', [BudgetController::class, 'index']);
        Route::put('budget', [BudgetController::class, 'replace']);
        Route::post('budget/copy-previous', [BudgetController::class, 'copyPrevious']);
        Route::delete('budget', [BudgetController::class, 'destroyMonth']);
        Route::delete('wallet/bulk', [WalletController::class, 'bulkDestroy']);
        Route::get('wallet/balances', [WalletController::class, 'balances']);
        Route::get('wallet/all', [WalletController::class, 'all']);
        Route::apiResource('wallet', WalletController::class)->names('wallet');
        Route::get('event/all', [EventController::class, 'all']);
        Route::apiResource('event', EventController::class)->names('event');
        Route::get('transaction/report', [TransactionController::class, 'report']);
        Route::get('transaction/category-trends', [TransactionController::class, 'categoryTrends']);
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
