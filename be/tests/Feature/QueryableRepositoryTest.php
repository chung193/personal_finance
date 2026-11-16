<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\Category;
use App\Infrastructure\Persistence\Repositories\EloquentCategoryRepository;
use Illuminate\Database\Eloquent\Builder;
use Tests\TestCase;

class QueryableRepositoryTest extends TestCase
{
    public function test_query_uses_an_eloquent_builder_as_its_subject(): void
    {
        $query = app(EloquentCategoryRepository::class)->query();

        $this->assertInstanceOf(Builder::class, $query->getEloquentBuilder());
        $this->assertInstanceOf(Category::class, $query->getEloquentBuilder()->getModel());
    }
}
