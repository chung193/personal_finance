<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Controllers\Api\Controller;
use App\Presentation\Http\Requests\StoreTransactionRequest;
use App\Application\Services\CreateTransactionService;
use App\Application\DTOs\CreateTransactionDTO;
use Illuminate\Http\JsonResponse;
use App\Infrastructure\Persistence\Models\Transaction;

class TransactionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(
        StoreTransactionRequest $request,
        CreateTransactionService $service
    ): JsonResponse {
        // 1. Chuyển request thành DTO
        $dto = CreateTransactionDTO::fromRequest(
            $request->validated(),
            auth()->id()
        );

        // 2. Giao việc cho Service xử lý
        $transaction = $service->execute($dto);

        // 3. Trả về kết quả
        return response()->json([
            'message' => 'Giao dịch thành công!',
            'data' => $transaction
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Transaction $transaction)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Transaction $transaction)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateTransactionRequest $request, Transaction $transaction)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Transaction $transaction)
    {
        //
    }
}
