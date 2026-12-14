<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class ProductIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'nullable', 'string', 'max:255'],
            'min_price' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'max_price' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'sort_by' => ['sometimes', 'string', 'in:price,created_at'],
            'sort_direction' => ['sometimes', 'string', 'in:asc,desc'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $minPrice = $this->input('min_price');
                $maxPrice = $this->input('max_price');

                if (
                    $minPrice !== null &&
                    $minPrice !== '' &&
                    $maxPrice !== null &&
                    $maxPrice !== '' &&
                    is_numeric($minPrice) &&
                    is_numeric($maxPrice) &&
                    (float) $maxPrice < (float) $minPrice
                ) {
                    $validator->errors()->add(
                        'max_price',
                        'Maximum price must be greater than or equal to minimum price.'
                    );
                }
            }
        ];
    }
}