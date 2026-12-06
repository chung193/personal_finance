<?php

namespace App\Presentation\Http\Requests;

use App\Enums\CategoryType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Infrastructure\Persistence\Models\Category;

class StoreCategoryRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(CategoryType::values())],
            'icon' => ['nullable', 'string', 'max:255'],
            'parent_id' => [
                'required', 'integer', 'min:0',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ((int) $value > 0 && ! Category::query()->whereKey($value)->exists()) {
                        $fail('Danh mục cha không tồn tại trong tài khoản hiện tại.');
                    }
                },
            ],
        ];
    }
}
