<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Requests\StoreWalletRequest;
use App\Presentation\Http\Requests\UpdateWalletRequest;
use App\Infrastructure\Persistence\Models\Wallet;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;
use App\Application\Services\WalletService;
use App\Domain\Contracts\WalletServiceInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Presentation\Http\Resources\WalletResource;

class WalletController extends Controller
{
    /**
     * WalletController constructor.
     */
    public function __construct(
        protected readonly WalletServiceInterface $walletService
    ) {}

    /**
     * Display a listing of the categorys with filtering, sorting, and pagination.
     */
    public function index(): JsonResponse
    {
        $wallet = $this->walletService->getFilteredwallets(request());

        return $this->successResponse(WalletResource::collection($wallet));
    }

    /**
     * Display all categorys.
     */
    public function all(): JsonResponse
    {
        $wallet = $this->walletService->getAllwallets();

        return $this->successResponse(WalletResource::collection($wallet));
    }

    /**
     * Display the specified category.
     */
    public function show(int $id): JsonResponse
    {
        $category = $this->walletService->getWalletById($id);

        return $this->successResponse(new WalletResource($category));
    }

    /**
     * Store a newly created category in storage.
     */
    public function store(StoreWalletRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->getAuthIdentifier();
        $category = $this->walletService->createWallet($data);

        return $this->createdResponse(new WalletResource($category));
    }

    /**
     * Update the specified category in storage.
     */
    public function update(UpdateWalletRequest $request, int $id): JsonResponse
    {
        $category = $this->walletService->updateWallet($id, $request->validated());

        return $this->successResponse(new WalletResource($category));
    }

    /**
     * Remove the specified category from storage.
     */
    public function destroy(int $id): JsonResponse
    {
        $this->walletService->deleteWallet($id);

        return $this->noContentResponse();
    }

    /**
     * Display a listing of active categorys.
     */
    public function active(): JsonResponse
    {
        $wallet = $this->walletService->getActivewallets();

        return $this->successResponse(WalletResource::collection($wallet));
    }

    /**
     * Remove the specified Users from storage.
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


    // public function export()
    // {
    //     return Excel::download(new WalletExport(), 'wallet.xlsx');
    // }
}
