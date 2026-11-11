<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Presentation\Http\Requests\StoreUserRequest;
use App\Presentation\Http\Resources\UserResource;
use App\Application\DTOs\UserDTO;
use App\Application\Services\UserService;
use Illuminate\Http\JsonResponse;
use App\Presentation\Http\Controllers\Api\BaseController as Controller;

class UserController extends Controller
{
    public function create(
        StoreUserRequest $request,
        UserService $service
    ): JsonResponse {
        try {
            // 1. Chuyển request thành DTO
            $dto = UserDTO::fromRequest($request->validated());

            // 2. Gọi Service xử lý logic
            $userEntity = $service->create($dto);

            // 3. Trả về kết quả qua ApiResponse Trait kết hợp API Resource
            return $this->success(
                new UserResource($userEntity),
                'Đăng ký tài khoản thành công!',
                201
            );
        } catch (\Exception $e) {
            return $this->error($e->getMessage(), 400);
        }
    }

    /**
     * CategoryController constructor.
     */
    public function __construct(
        protected readonly CategoryServiceInterface $categoryService
    ) {}

    /**
     * Display a listing of the categorys with filtering, sorting, and pagination.
     */
    public function index(): JsonResponse
    {
        $categories = $this->categoryService->getFilteredCategories(request());

        return $this->successResponse(CategoryWithParentResource::collection($categories));
    }

    /**
     * Display all categorys.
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
    public function store(CategoryStoreRequest $request): JsonResponse
    {
        $category = $this->categoryService->createCategory($request->validated());

        return $this->createdResponse(new CategoryResource($category));
    }

    /**
     * Update the specified category in storage.
     */
    public function update(CategoryUpdateRequest $request, int $id): JsonResponse
    {
        $category = $this->categoryService->updateCategory($id, $request->validated());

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
     * Display a listing of active categorys.
     */
    public function active(): JsonResponse
    {
        $categories = $this->categoryService->getActiveCategories();

        return $this->successResponse(CategoryResource::collection($categories));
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
            'message' => "Deleted {$count} categories successfully"
        ]);
    }


    public function export()
    {
        return Excel::download(new CategoryExport(), 'categories.xlsx');
    }
}
