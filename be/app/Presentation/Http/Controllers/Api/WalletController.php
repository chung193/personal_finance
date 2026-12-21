<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Domain\Contracts\WalletServiceInterface;
use App\Infrastructure\Persistence\Models\Wallet;
use App\Presentation\Http\Requests\StoreWalletRequest;
use App\Presentation\Http\Requests\UpdateWalletRequest;
use App\Presentation\Http\Resources\WalletResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WalletController extends BaseController
{
    /**
     * WalletController constructor.
     */
    public function __construct(
        protected readonly WalletServiceInterface $walletService
    ) {}

    /**
     * Display a listing of the wallets with filtering, sorting, and pagination.
     */
    public function index(): JsonResponse
    {
        $wallet = $this->walletService->getFilteredWallets(request());

        return $this->successResponse(WalletResource::collection($wallet));
    }

    /**
     * Display all wallets.
     */
    public function all(): JsonResponse
    {
        $wallet = $this->walletService->getAllWallets();

        return $this->successResponse(WalletResource::collection($wallet));
    }

    /** Return wallet balances without loading every transaction into the client. */
    public function balances(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->getAuthIdentifier();
        $wallets = $this->walletService->getAllWallets();
        $activity = DB::table('wallet_balance_summaries')
            ->where('user_id', $userId)
            ->whereIn('wallet_id', $wallets->pluck('id'))
            ->get()
            ->keyBy('wallet_id');

        $result = $wallets->map(function ($wallet) use ($activity, $request) {
            $summary = $activity->get($wallet->id);
            $transferNet = (float) ($summary->transfer_net_amount ?? 0);
            $activityNet = (float) ($summary->activity_net_amount ?? 0);
            $attributes = [
                'initial_amount' => round((float) $wallet->amount - $transferNet, 2),
                'current_balance' => round((float) $wallet->amount + $activityNet, 2),
                'transfer_net_amount' => round($transferNet, 2),
            ];
            if ($wallet->wallet_type === Wallet::TYPE_CREDIT_CARD) {
                $attributes['credit_used_amount'] = round(max(0, -($activityNet + $transferNet)), 2);
            }

            return array_merge((new WalletResource($wallet))->resolve($request), $attributes);
        });

        return $this->successResponse($result);
    }

    /**
     * Display the specified wallet.
     */
    public function show(int $id): JsonResponse
    {
        $wallet = $this->walletService->getWalletById($id);

        return $this->successResponse(new WalletResource($wallet));
    }

    /**
     * Store a newly created wallet in storage.
     */
    public function store(StoreWalletRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->getAuthIdentifier();
        $wallet = $this->walletService->createWallet($data);

        return $this->createdResponse(new WalletResource($wallet));
    }

    /**
     * Update the specified wallet in storage.
     */
    public function update(UpdateWalletRequest $request, int $id): JsonResponse
    {
        $wallet = $this->walletService->updateWallet($id, $request->validated());

        return $this->successResponse(new WalletResource($wallet));
    }

    /**
     * Remove the specified wallet from storage.
     */
    public function destroy(int $id): JsonResponse
    {
        $this->walletService->deleteWallet($id);

        return $this->noContentResponse();
    }

    /**
     * Display a listing of active wallets.
     */
    public function active(): JsonResponse
    {
        $wallet = $this->walletService->getActivewallets();

        return $this->successResponse(WalletResource::collection($wallet));
    }

    /**
     * Remove the specified wallets from storage.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:wallets,id',
        ]);

        $count = $this->walletService->deleteWallets($validated['ids']);

        return $this->successResponse([
            'message' => "Deleted {$count} wallets successfully",
            'deleted_count' => $count,
        ]);
    }
}
