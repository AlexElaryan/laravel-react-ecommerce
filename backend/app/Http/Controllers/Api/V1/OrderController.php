<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\OrderIndexRequest;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use App\Support\Money;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    private const MAX_AMOUNT_MINOR_UNITS = 9_999_999_999;

    public function store(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);

        $order = DB::transaction(function () use ($user): Order {
            $cart = $user->cart()
                ->lockForUpdate()
                ->first();

            if ($cart === null) {
                throw ValidationException::withMessages([
                    'cart' => 'Your cart is empty.',
                ]);
            }

            $cartItems = $cart->items()
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => 'Your cart is empty.',
                ]);
            }

            $productIds = $cartItems->pluck('product_id')
                ->unique()
                ->sort()
                ->values();

            $products = Product::query()
                ->whereIn('id', $productIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy(fn (Product $product): int => (int) $product->getKey());

            $orderItems = [];
            $totalMinorUnits = 0;

            foreach ($cartItems as $cartItem) {
                $product = $products->get((int) $cartItem->product_id);

                if (! $product instanceof Product || ! $product->is_active) {
                    throw ValidationException::withMessages([
                        'cart' => 'One or more products in your cart are no longer available.',
                    ]);
                }

                $quantity = (int) $cartItem->quantity;

                if ($quantity < 1 || $quantity > $product->stock) {
                    throw ValidationException::withMessages([
                        'cart' => "There is insufficient stock for {$product->title}.",
                    ]);
                }

                $unitPriceMinorUnits = Money::toMinorUnits((string) $product->price);

                if (
                    $unitPriceMinorUnits < 1
                    || $quantity > intdiv(self::MAX_AMOUNT_MINOR_UNITS, $unitPriceMinorUnits)
                ) {
                    throw ValidationException::withMessages([
                        'cart' => 'An order item exceeds the maximum supported amount.',
                    ]);
                }

                $subtotalMinorUnits = $unitPriceMinorUnits * $quantity;

                if ($totalMinorUnits > self::MAX_AMOUNT_MINOR_UNITS - $subtotalMinorUnits) {
                    throw ValidationException::withMessages([
                        'cart' => 'The order total exceeds the maximum supported amount.',
                    ]);
                }

                $totalMinorUnits += $subtotalMinorUnits;
                $orderItems[] = [
                    'product' => $product,
                    'product_id' => $product->id,
                    'product_title' => $product->title,
                    'product_price' => $product->price,
                    'quantity' => $quantity,
                    'subtotal' => Money::fromMinorUnits($subtotalMinorUnits),
                ];
            }

            $order = $user->orders()->create([
                'total_amount' => Money::fromMinorUnits($totalMinorUnits),
                'status' => 'pending',
            ]);

            foreach ($orderItems as $item) {
                $order->items()->create([
                    'product_id' => $item['product_id'],
                    'product_title' => $item['product_title'],
                    'product_price' => $item['product_price'],
                    'quantity' => $item['quantity'],
                    'subtotal' => $item['subtotal'],
                ]);

                $product = $item['product'];
                $product->stock -= $item['quantity'];
                $product->saveOrFail();
            }

            $cart->items()->delete();

            return $order->load('items');
        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Order placed successfully',
            'data' => [
                'order' => $this->orderData($order),
            ],
        ], 201);
    }

    public function index(OrderIndexRequest $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $filters = $request->validated();
        $orders = $user->orders()
            ->with('items')
            ->latest()
            ->paginate($filters['per_page'] ?? 12)
            ->appends($filters);

        $orders->through(fn (Order $order): array => $this->orderData($order));

        return response()->json([
            'success' => true,
            'message' => 'Order history retrieved successfully',
            'data' => [
                'orders' => $orders,
            ],
        ]);
    }

    public function show(Request $request, int $order): JsonResponse
    {
        $order = $this->authenticatedUser($request)
            ->orders()
            ->with('items')
            ->findOrFail($order);

        return response()->json([
            'success' => true,
            'message' => 'Order retrieved successfully',
            'data' => [
                'order' => $this->orderData($order),
            ],
        ]);
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        return $user;
    }

    /**
     * @return array{id: int, total_amount: string, status: string, created_at: mixed, items: list<array<string, mixed>>}
     */
    private function orderData(Order $order): array
    {
        /** @var Collection<int, OrderItem> $items */
        $items = $order->items;

        return [
            'id' => $order->id,
            'total_amount' => $order->total_amount,
            'status' => $order->status,
            'created_at' => $order->created_at,
            'items' => $items->map(fn (OrderItem $item): array => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_title' => $item->product_title,
                'product_price' => $item->product_price,
                'quantity' => $item->quantity,
                'subtotal' => $item->subtotal,
            ])->all(),
        ];
    }
}
