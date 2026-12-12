<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\OrderIndexRequest;
use App\Http\Requests\Admin\OrderStatusUpdateRequest;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    private const ALLOWED_TRANSITIONS = [
        Order::STATUS_PENDING => [
            Order::STATUS_PROCESSING,
            Order::STATUS_CANCELLED,
        ],
        Order::STATUS_PROCESSING => [
            Order::STATUS_PAID,
            Order::STATUS_CANCELLED,
        ],
        Order::STATUS_PAID => [],
        Order::STATUS_CANCELLED => [],
    ];

    public function index(OrderIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $query = Order::query()
            ->with('user:id,name,surname,email')
            ->withCount('items');

        if (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (isset($filters['search']) && $filters['search'] !== '') {
            $search = $filters['search'];

            $query->where(function (Builder $query) use ($search): void {
                $query->whereHas('user', function (Builder $customerQuery) use ($search): void {
                    $pattern = '%'.$search.'%';

                    $customerQuery
                        ->where('name', 'like', $pattern)
                        ->orWhere('surname', 'like', $pattern)
                        ->orWhere('email', 'like', $pattern);
                });

                if (ctype_digit($search)) {
                    $query->orWhere('orders.id', (int) $search);
                }
            });
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortDirection = $filters['sort_direction'] ?? 'desc';

        $orders = $query
            ->orderBy($sortBy, $sortDirection)
            ->orderByDesc('orders.id')
            ->paginate($filters['per_page'] ?? 12)
            ->appends($filters);

        $orders->through(fn (Order $order): array => $this->summaryData($order));

        return response()->json([
            'success' => true,
            'message' => 'Orders retrieved successfully',
            'data' => [
                'orders' => $orders,
            ],
        ]);
    }

    public function show(int $order): JsonResponse
    {
        $order = Order::query()
            ->with(['user:id,name,surname,email', 'items'])
            ->findOrFail($order);

        return response()->json([
            'success' => true,
            'message' => 'Order retrieved successfully',
            'data' => [
                'order' => $this->detailData($order),
            ],
        ]);
    }

    public function updateStatus(OrderStatusUpdateRequest $request, int $order): JsonResponse
    {
        $status = $request->validated()['status'];

        $order = DB::transaction(function () use ($order, $status): Order {
            $order = Order::query()
                ->lockForUpdate()
                ->findOrFail($order);

            if ($order->status === $status) {
                return $order->load(['user:id,name,surname,email', 'items']);
            }

            if (! in_array($status, self::ALLOWED_TRANSITIONS[$order->status] ?? [], true)) {
                throw ValidationException::withMessages([
                    'status' => 'The requested order status transition is not allowed.',
                ]);
            }

            if ($status === Order::STATUS_CANCELLED) {
                $this->restoreStock($order);
            }

            $order->status = $status;
            $order->saveOrFail();

            return $order->load(['user:id,name,surname,email', 'items']);
        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully',
            'data' => [
                'order' => $this->detailData($order),
            ],
        ]);
    }

    private function restoreStock(Order $order): void
    {
        $items = $order->items()
            ->orderBy('id')
            ->lockForUpdate()
            ->get();
        $productIds = $items->pluck('product_id')
            ->filter()
            ->unique()
            ->sort()
            ->values();

        if ($productIds->isEmpty()) {
            return;
        }

        $products = Product::query()
            ->whereIn('id', $productIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy(fn (Product $product): int => (int) $product->getKey());

        foreach ($items as $item) {
            $product = $item->product_id === null
                ? null
                : $products->get((int) $item->product_id);

            if ($product instanceof Product) {
                $product->stock += $item->quantity;
            }
        }

        foreach ($products as $product) {
            $product->saveOrFail();
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function summaryData(Order $order): array
    {
        return [
            'id' => $order->id,
            'customer' => $this->customerData($order),
            'total_amount' => $order->total_amount,
            'status' => $order->status,
            'items_count' => $order->items_count,
            'created_at' => $order->created_at,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function detailData(Order $order): array
    {
        /** @var Collection<int, OrderItem> $items */
        $items = $order->items;

        return [
            'id' => $order->id,
            'customer' => $this->customerData($order),
            'total_amount' => $order->total_amount,
            'status' => $order->status,
            'items' => $items->map(fn (OrderItem $item): array => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_title' => $item->product_title,
                'product_price' => $item->product_price,
                'quantity' => $item->quantity,
                'subtotal' => $item->subtotal,
            ])->all(),
            'created_at' => $order->created_at,
            'updated_at' => $order->updated_at,
        ];
    }

    /**
     * @return array{id: int, name: string, surname: string, email: string}
     */
    private function customerData(Order $order): array
    {
        $customer = $order->user;

        return [
            'id' => $customer->id,
            'name' => $customer->name,
            'surname' => $customer->surname,
            'email' => $customer->email,
        ];
    }
}
