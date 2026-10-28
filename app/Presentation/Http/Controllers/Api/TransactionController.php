<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Controllers\Api\BaseController as Controller;
use App\Presentation\Http\Requests\StoreTransactionRequest;
use App\Application\Services\CreateTransactionService;
use App\Application\DTOs\CreateTransactionDTO;
use Illuminate\Http\JsonResponse;
use App\Infrastructure\Persistence\Models\Transaction;

class TransactionController extends Controller {}
