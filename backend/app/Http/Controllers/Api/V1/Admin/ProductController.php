<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ProductIndexRequest;
use App\Http\Requests\Admin\ProductStoreRequest;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProductController extends Controller
{
    public function index(ProductIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = Product::query()->latest();

        if (isset($filters['search']) && $filters['search'] !== '') {
            $query->where(
                'title',
                'like',
                '%' . $filters['search'] . '%'
            );
        }

        if (array_key_exists('is_active', $filters)) {
            $query->where('is_active', $filters['is_active']);
        }

        $perPage = $filters['per_page'] ?? 12;

        $products = $query->paginate($perPage)->appends($filters);

        return response()->json([
            'success' => true,
            'message' => 'Products retrieved successfully',
            'data' => [
                'products' => $products,
            ],
        ], 200);
    }

    public function store(ProductStoreRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $image = $validated['image'] ?? null;
        unset($validated['image']);

        $imagePath = $image?->store('products', 'public');

        $validated['image'] = $imagePath;
        $validated['is_active'] ??= true;

        try {
            $product = Product::create($validated);
        } catch (Throwable $exception) {
            if ($imagePath !== null) {
                Storage::disk('public')->delete($imagePath);
            }

            throw $exception;
        }

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully',
            'data' => [
                'product' => [
                    'id' => $product->id,
                    'title' => $product->title,
                    'description' => $product->description,
                    'image_url' => $product->image
                        ? Storage::disk('public')->url($product->image)
                        : null,
                    'price' => $product->price,
                    'stock' => $product->stock,
                    'is_active' => $product->is_active,
                ],
            ],
        ], 201);
    }
}