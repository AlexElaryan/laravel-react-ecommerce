<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cart\AddCartItemRequest;
use App\Http\Requests\Cart\UpdateCartItemRequest;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use App\Support\Money;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $cart = $this->authenticatedUser($request)
            ->cart()
            ->with('items.product')
            ->first();

        return $this->cartResponse($cart, 'Cart retrieved successfully');
    }

    public function store(AddCartItemRequest $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $validated = $request->validated();

        $cart = DB::transaction(function () use ($user, $validated): Cart {
            $product = Product::query()
                ->lockForUpdate()
                ->findOrFail($validated['product_id']);

            if (! $product->is_active) {
                throw ValidationException::withMessages([
                    'product_id' => 'This product is not available.',
                ]);
            }

            $cart = $user->cart()->firstOrCreate();
            $cart = Cart::query()
                ->lockForUpdate()
                ->findOrFail($cart->getKey());

            $cartItem = $cart->items()
                ->where('product_id', $product->id)
                ->lockForUpdate()
                ->first();

            $quantity = (int) ($cartItem?->quantity ?? 0) + (int) $validated['quantity'];

            if ($quantity > $product->stock) {
                throw ValidationException::withMessages([
                    'quantity' => 'The requested quantity exceeds available stock.',
                ]);
            }

            if ($cartItem === null) {
                $cart->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                ]);
            } else {
                $cartItem->quantity = $quantity;
                $cartItem->saveOrFail();
            }

            return $cart->load('items.product');
        });

        return $this->cartResponse($cart, 'Product added to cart successfully', 201);
    }

    public function update(UpdateCartItemRequest $request, int $id): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $quantity = (int) $request->validated('quantity');

        $cart = DB::transaction(function () use ($user, $id, $quantity): Cart {
            $cartItem = $this->cartItemForUser($user, $id);
            $product = Product::query()
                ->lockForUpdate()
                ->findOrFail($cartItem->product_id);

            if (! $product->is_active) {
                throw ValidationException::withMessages([
                    'quantity' => 'This product is not available.',
                ]);
            }

            if ($quantity > $product->stock) {
                throw ValidationException::withMessages([
                    'quantity' => 'The requested quantity exceeds available stock.',
                ]);
            }

            $cart = Cart::query()
                ->lockForUpdate()
                ->findOrFail($cartItem->cart_id);
            $cartItem = $cart->items()
                ->lockForUpdate()
                ->findOrFail($id);

            $cartItem->quantity = $quantity;
            $cartItem->saveOrFail();

            return $cart->load('items.product');
        });

        return $this->cartResponse($cart, 'Cart item updated successfully');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $this->authenticatedUser($request);

        $cart = DB::transaction(function () use ($user, $id): Cart {
            $cartItem = $this->cartItemForUser($user, $id);
            $cart = Cart::query()
                ->lockForUpdate()
                ->findOrFail($cartItem->cart_id);
            $cartItem = $cart->items()
                ->lockForUpdate()
                ->findOrFail($id);

            $cartItem->delete();

            return $cart->load('items.product');
        });

        return $this->cartResponse($cart, 'Cart item removed successfully');
    }

    public function clear(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);

        $cart = DB::transaction(function () use ($user): ?Cart {
            $cart = $user->cart()
                ->lockForUpdate()
                ->first();

            if ($cart === null) {
                return null;
            }

            $cart->items()->delete();

            return $cart->load('items.product');
        });

        return $this->cartResponse($cart, 'Cart cleared successfully');
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        return $user;
    }

    private function cartItemForUser(User $user, int $id): CartItem
    {
        $cartItem = CartItem::query()
            ->with('cart')
            ->findOrFail($id);

        if ((int) $cartItem->cart->user_id !== (int) $user->getKey()) {
            abort(403);
        }

        return $cartItem;
    }

    private function cartResponse(?Cart $cart, string $message, int $status = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => [
                'cart' => $this->cartData($cart),
            ],
        ], $status);
    }

    /**
     * @return array{id: int|null, items: list<array<string, mixed>>, total_amount: string}
     */
    private function cartData(?Cart $cart): array
    {
        $cart?->loadMissing('items.product');
        $items = [];
        $totalCents = 0;

        foreach ($cart?->items ?? [] as $cartItem) {
            $product = $cartItem->product;

            if (! $product instanceof Product) {
                throw (new ModelNotFoundException)->setModel(Product::class, [$cartItem->product_id]);
            }

            $subtotalCents = Money::toMinorUnits((string) $product->price) * $cartItem->quantity;
            $totalCents += $subtotalCents;

            $items[] = [
                'id' => $cartItem->id,
                'product_id' => $product->id,
                'quantity' => $cartItem->quantity,
                'subtotal' => Money::fromMinorUnits($subtotalCents),
                'product' => [
                    'id' => $product->id,
                    'title' => $product->title,
                    'image_url' => $product->image
                        ? Storage::disk('public')->url($product->image)
                        : null,
                    'price' => $product->price,
                    'stock' => $product->stock,
                    'is_active' => $product->is_active,
                ],
            ];
        }

        return [
            'id' => $cart?->id,
            'items' => $items,
            'total_amount' => Money::fromMinorUnits($totalCents),
        ];
    }
}
