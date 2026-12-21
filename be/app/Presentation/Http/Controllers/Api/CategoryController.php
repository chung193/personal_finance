<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Application\Services\WalletBalanceLedger;
use App\Domain\Contracts\CategoryServiceInterface;
use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Models\Transaction;
use App\Presentation\Http\Requests\StoreCategoryRequest;
use App\Presentation\Http\Requests\UpdateCategoryRequest;
use App\Presentation\Http\Resources\CategoryResource;
use App\Presentation\Http\Resources\CategoryWithParentResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CategoryController extends BaseController
{
    /**
     * CategoryController constructor.
     */
    public function __construct(
        protected readonly CategoryServiceInterface $categoryService
    ) {}

    /**
     * Display a listing of the categories with filtering, sorting, and pagination.
     */
    public function index(): JsonResponse
    {
        $categories = $this->categoryService->getFilteredCategories(request());

        return $this->successResponse(CategoryWithParentResource::collection($categories));
    }

    /**
     * Display all categories.
     */
    public function all(): JsonResponse
    {
        $categories = $this->categoryService->getAllCategories();

        return $this->successResponse(CategoryResource::collection($categories));
    }

    /**
     * Display the specified category.
     */
    public function show(int $id): JsonResponse
    {
        $category = $this->categoryService->getCategoryById($id);

        return $this->successResponse(new CategoryResource($category));
    }

    /**
     * Store a newly created category in storage.
     */
    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->getAuthIdentifier();
        $category = $this->categoryService->createCategory($data);

        return $this->createdResponse(new CategoryResource($category));
    }

    /**
     * Update the specified category in storage.
     */
    public function update(UpdateCategoryRequest $request, int $id): JsonResponse
    {
        $data = $request->validated();
        $category = DB::transaction(function () use ($id, $data) {
            $current = $this->categoryService->getCategoryById($id);
            $typeChanges = isset($data['type']) && $data['type'] !== $current->type->value;
            if (! $typeChanges) {
                return $this->categoryService->updateCategory($id, $data);
            }

            $transactions = Transaction::query()->where('category_id', $id)->get();
            WalletBalanceLedger::lockWallets($transactions->pluck('wallet_id'));
            WalletBalanceLedger::apply($transactions, -1);
            $updated = $this->categoryService->updateCategory($id, $data);
            WalletBalanceLedger::apply($transactions);

            return $updated;
        });

        return $this->successResponse(new CategoryResource($category));
    }

    /**
     * Remove the specified category from storage.
     */
    public function destroy(int $id): JsonResponse
    {
        $this->categoryService->deleteCategory($id);

        return $this->noContentResponse();
    }

    /**
     * Display a listing of active categories.
     */
    public function active(): JsonResponse
    {
        $categories = $this->categoryService->getActiveCategories();

        return $this->success(CategoryResource::collection($categories));
    }

    /**
     * Remove the specified Users from storage.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:categories,id',
        ]);

        $count = $this->categoryService->deleteCategories($validated['ids']);

        return $this->successResponse([
            'message' => "Deleted {$count} categories successfully",
        ]);
    }
}
