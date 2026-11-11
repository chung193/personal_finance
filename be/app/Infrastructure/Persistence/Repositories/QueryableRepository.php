<?php

namespace App\Infrastructure\Persistence\Repositories;

use App\Domain\Repositories\QueryableRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Spatie\QueryBuilder\QueryBuilder;

abstract class QueryableRepository extends BaseRepository implements QueryableRepositoryInterface
{
    /**
     * Khai báo phương thức trừu tượng để các Repository con (như EloquentCategoryRepository) 
     * trả về chuỗi Class của Model hoặc instance tùy thiết kế của ông.
     * Nếu EloquentCategoryRepository dùng protected function model(): string { return Category::class; }
     */
    abstract protected function model(): string;

    /**
     * Override lại constructor để tự động khởi tạo model dựa trên hàm model() của class con,
     * giúp BaseRepository không bị thiếu instance $model.
     */
    public function __construct()
    {
        parent::__construct(app($this->model()));
    }

    /**
     * Đồng bộ chuẩn chữ ký hàm query() với BaseRepository nhưng tự động nạp 
     * các giá trị mặc định từ các hàm allowed của Repository con nếu không truyền vào.
     */
    public function query(
        array $allowedFilters = [],
        array $allowedSorts = [],
        array $allowedIncludes = [],
        array $allowedFields = [],
        bool $allowedTrashed = false
    ): QueryBuilder {
        $filters = !empty($allowedFilters) ? $allowedFilters : $this->getAllowedFilters();
        $sorts = !empty($allowedSorts) ? $allowedSorts : $this->getAllowedSorts();
        $includes = !empty($allowedIncludes) ? $allowedIncludes : $this->getAllowedIncludes();
        $fields = !empty($allowedFields) ? $allowedFields : $this->getAllowedFields();

        // Gọi thẳng parent::query để tận dụng cấu hình Spatie chuẩn từ BaseRepository
        return parent::query($filters, $sorts, $includes, $fields, $allowedTrashed);
    }

    /**
     * Get filtered, sorted, and included resources.
     */
    public function getFiltered(array $columns = ['*']): Collection
    {
        return $this->query()->get($columns);
    }

    /**
     * Get paginated, filtered, sorted, and included resources.
     */
    public function paginateFiltered(
        int $perPage = 15,
        array $columns = ['*'],
        array $searchable = ['name']
    ): LengthAwarePaginator {
        $perPage = request('per_page', $perPage);
        $keyword = request('keyword');

        $query = $this->query();

        if ($keyword) {
            $query->where(function ($q) use ($keyword, $searchable) {
                foreach ($searchable as $column) {
                    $q->orWhere($column, 'like', "%{$keyword}%");
                }
            });
        }

        return $query->paginate($perPage, $columns)->appends(request()->query());
    }

    /**
     * Get allowed filters for this repository.
     */
    public function getAllowedFilters(): array
    {
        return [];
    }

    /**
     * Get allowed sorts for this repository.
     */
    public function getAllowedSorts(): array
    {
        return [];
    }

    /**
     * Get allowed includes for this repository.
     */
    public function getAllowedIncludes(): array
    {
        return [];
    }

    /**
     * Get allowed fields for this repository.
     */
    public function getAllowedFields(): array
    {
        return [];
    }

    /**
     * Ghi đè hàm paginate để dung hòa giữa BaseRepository và QueryableRepositoryInterface
     */
    public function paginate(
        mixed $allowedFilters = 15,
        array $allowedSorts = [],
        int $defaultPerPage = 15,
        array $columns = ['*']
    ): LengthAwarePaginator {
        // Nếu tham số đầu tiên truyền vào là số (int), ta hiểu đó là $perPage theo chuẩn Interface thông thường
        if (is_int($allowedFilters)) {
            $perPage = $allowedFilters;
            return $this->paginateFiltered($perPage, $columns);
        }

        // Nếu truyền vào mảng filters theo chuẩn BaseRepository cũ thì gọi ngược lại logic của lớp cha
        return parent::paginate(
            is_array($allowedFilters) ? $allowedFilters : [],
            $allowedSorts,
            $defaultPerPage
        );
    }

    /**
     * Ghi đè hàm all để dung hòa chữ ký giữa BaseRepository và Interface
     */
    public function all(array $columns = ['*']): Collection
    {
        // Có thể dùng trực tiếp model hoặc gọi qua query builder để lấy đúng các cột được chỉ định
        return $this->model->all($columns);
    }
}
