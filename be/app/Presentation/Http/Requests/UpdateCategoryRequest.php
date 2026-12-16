<?php

namespace App\Presentation\Http\Requests;

use App\Enums\CategoryType;
use App\Infrastructure\Persistence\Models\Category;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCategoryRequest extends FormRequest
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
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'required', Rule::in(CategoryType::values())],
            'icon' => ['sometimes', 'nullable', 'string', 'max:255'],
            'parent_id' => [
                'sometimes', 'nullable', 'integer', 'min:0',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($value !== null && (int) $value > 0 && ! Category::query()->whereKey($value)->exists()) {
                        $fail('Danh mục cha không tồn tại trong tài khoản hiện tại.');
                    }
                },
            ],
        ];
    }
}
