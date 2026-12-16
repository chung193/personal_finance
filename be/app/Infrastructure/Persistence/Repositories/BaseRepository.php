<?php

namespace App\Infrastructure\Persistence\Repositories;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\AllowedSort;
use Spatie\QueryBuilder\QueryBuilder;

abstract class BaseRepository
{
    protected Model $model;

    public function __construct(Model $model)
    {
        $this->model = $model;
    }

    /**
     * Initialize Spatie Query Builder.
     *
     * @param  array<AllowedFilter|string>  $allowedFilters
     * @param  array<AllowedSort|string>  $allowedSorts
     */
    public function query(
        array $allowedFilters = [],
        array $allowedSorts = [],
        array $allowedIncludes = [],
        array $allowedFields = [],
        bool $allowedTrashed = false
    ): QueryBuilder {
        // Ép phẳng triệt để và lọc bỏ các giá trị rỗng/null để chống dính mảng lồng nhau
        $allowedFilters = array_values(array_filter(Arr::flatten($allowedFilters)));
        $allowedSorts = array_values(array_filter(Arr::flatten($allowedSorts)));
        $allowedIncludes = array_values(array_filter(Arr::flatten($allowedIncludes)));
        $allowedFields = array_values(array_filter(Arr::flatten($allowedFields)));

        $query = QueryBuilder::for($this->model->newQuery());

        if ($allowedTrashed) {
            $query->withTrashed();
        }

        return $query
            ->allowedFilters(...$allowedFilters)
            ->allowedSorts(...$allowedSorts)
            ->allowedIncludes(...$allowedIncludes)
            ->allowedFields(...$allowedFields);
    }

    /**
     * Hàm phân trang dùng chung cho mọi Model tích hợp sẵn Spatie
     */
    public function paginate(array $allowedFilters = [], array $allowedSorts = [], int $defaultPerPage = 15): LengthAwarePaginator
    {
        return $this->query(
            $allowedFilters,
            $allowedSorts,
            [],
            [],
        )
            ->paginate(request()->input('per_page', $defaultPerPage))
            ->appends(request()->query());
    }

    public function all(): Collection
    {
        return $this->model->all();
    }

    /**
     * Tìm bản ghi theo ID (Alias tương thích ngược với chuẩn Eloquent find)
     */
    public function find(int $id, array $columns = ['*']): ?Model
    {
        return $this->model->find($id, $columns);
    }

    public function findById(int $id): ?Model
    {
        return $this->model->find($id);
    }

    /**
     * Find resource by field
     */
    public function findByField(string $field, mixed $value, array $columns = ['*']): ?Model
    {
        return $this->model->getModel()->where($field, $value)->first($columns);
    }

    /**
     * Find resource or fail
     */
    public function findOrFail(int $id, array $columns = ['*']): Model
    {
        return $this->model->findOrFail($id, $columns);
    }

    public function create(array $data): Model
    {
        return $this->model->create($data);
    }

    public function update(int $id, array $data): Model
    {
        $model = $this->findOrFail($id);
        $model->update($data);

        return $model->fresh();
    }

    public function delete(int $id): bool
    {
        $record = $this->findOrFail($id);

        return $record ? $record->delete() : false;
    }

    /**
     * Get model instance
     */
    public function getModel(): Model
    {
        return $this->model;
    }

    public function count(array $conditions = []): int
    {
        // reset query mỗi lần
        $query = $this->model->getModel()->newQuery();

        foreach ($conditions as $field => $value) {
            $query->where($field, $value);
        }

        return $query->count();
    }
}
