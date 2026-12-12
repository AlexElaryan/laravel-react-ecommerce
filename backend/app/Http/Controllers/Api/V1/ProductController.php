<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductIndexRequest;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    public function index(ProductIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = Product::query()
            ->where('is_active', true);

        if (!empty($filters['search'])) {
            $query->where(
                'title',
                'like',
                '%' . $filters['search'] . '%'
            );
        }

        if (isset($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }

        if (isset($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortDirection = $filters['sort_direction'] ?? 'desc';

        $query->orderBy($sortBy, $sortDirection)
            ->orderBy('id', 'desc');

        $perPage = $filters['per_page'] ?? 12;

        $products = $query->paginate($perPage)->appends($filters);

        $products->through(
            fn (Product $product) => $this->productData($product)
        );

        return response()->json([
            'success' => true,
            'message' => 'Products retrieved successfully',
            'data' => [
                'products' => $products,
            ],
        ], 200);
    }

    public function show(int $product): JsonResponse
    {
        $product = Product::query()
            ->where('is_active', true)
            ->findOrFail($product);

        return response()->json([
            'success' => true,
            'message' => 'Product retrieved successfully',
            'data' => [
                'product' => $this->productData($product),
            ],
        ], 200);
    }

    private function productData(Product $product): array
    {
        return [
            'id' => $product->id,
            'title' => $product->title,
            'description' => $product->description,
            'image_url' => $product->image
                ? Storage::disk('public')->url($product->image)
                : null,
            'price' => $product->price,
            'stock' => $product->stock,
            'created_at' => $product->created_at,
        ];
    }
}