<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ProductIndexRequest;
use App\Http\Requests\Admin\ProductStoreRequest;
use App\Http\Requests\Admin\ProductUpdateRequest;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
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
                '%'.$filters['search'].'%'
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

        if ($image !== null && ! is_string($imagePath)) {
            throw new RuntimeException('Unable to store the product image.');
        }

        $validated['image'] = $imagePath;
        $validated['is_active'] ??= true;

        try {
            $product = Product::create($validated);
        } catch (Throwable $exception) {
            if ($imagePath !== null) {
                $this->deleteStoredImage($imagePath);
            }

            throw $exception;
        }

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully',
            'data' => [
                'product' => $this->productData($product),
            ],
        ], 201);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Product retrieved successfully',
            'data' => [
                'product' => $this->productData($product),
            ],
        ]);
    }

    public function update(ProductUpdateRequest $request, Product $product): JsonResponse
    {
        $validated = $request->validated();
        $image = $validated['image'] ?? null;
        unset($validated['image']);

        $oldImagePath = $product->image;
        $newImagePath = $image?->store('products', 'public');

        if ($image !== null && ! is_string($newImagePath)) {
            throw new RuntimeException('Unable to store the product image.');
        }

        if ($newImagePath !== null) {
            $validated['image'] = $newImagePath;
        }

        try {
            $product->fill($validated);
            $product->saveOrFail();
        } catch (Throwable $exception) {
            if ($newImagePath !== null) {
                $this->deleteStoredImage($newImagePath);
            }

            throw $exception;
        }

        if ($newImagePath !== null && $oldImagePath !== null) {
            $this->deleteStoredImage($oldImagePath);
        }

        $product->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully',
            'data' => [
                'product' => $this->productData($product),
            ],
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->is_active = false;
        $product->saveOrFail();

        return response()->json([
            'success' => true,
            'message' => 'Product deactivated successfully',
            'data' => [
                'product' => $this->productData($product),
            ],
        ]);
    }

    /**
     * @return array<string, bool|int|string|null>
     */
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
            'is_active' => $product->is_active,
        ];
    }

    private function deleteStoredImage(string $path): void
    {
        try {
            if (! Storage::disk('public')->delete($path)) {
                report(new RuntimeException('Unable to remove a product image from storage.'));
            }
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
