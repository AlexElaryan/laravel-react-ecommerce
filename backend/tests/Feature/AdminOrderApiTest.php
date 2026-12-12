<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use RuntimeException;
use Tests\TestCase;

class AdminOrderApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_admin_order_endpoints(): void
    {
        $this->getJson('/api/v1/admin/orders')->assertUnauthorized();
        $this->getJson('/api/v1/admin/orders/1')->assertUnauthorized();
        $this->patchJson('/api/v1/admin/orders/1/status', ['status' => 'processing'])
            ->assertUnauthorized();
    }

    public function test_customer_cannot_access_admin_order_endpoints(): void
    {
        $customer = $this->createUser('customer');

        $this->actingAs($customer)
            ->getJson('/api/v1/admin/orders')
            ->assertForbidden();

        $this->getJson('/api/v1/admin/orders/1')->assertForbidden();
        $this->patchJson('/api/v1/admin/orders/1/status', ['status' => 'processing'])
            ->assertForbidden();
    }

    public function test_admin_can_retrieve_all_orders_with_safe_customer_summaries(): void
    {
        $admin = $this->createUser('admin');
        $firstCustomer = $this->createUser('customer', [
            'name' => 'Ada',
            'surname' => 'Lovelace',
            'email' => 'ada@example.test',
        ]);
        $secondCustomer = $this->createUser('customer', [
            'name' => 'Grace',
            'surname' => 'Hopper',
            'email' => 'grace@example.test',
        ]);
        $product = $this->createProduct();
        $firstOrder = $this->createOrder($firstCustomer, $product);
        $secondOrder = $this->createOrder($secondCustomer, $product, [
            'total_amount' => '25.00',
            'status' => Order::STATUS_PROCESSING,
        ]);

        $response = $this->actingAs($admin)
            ->getJson('/api/v1/admin/orders');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.orders.total', 2)
            ->assertJsonPath('data.orders.per_page', 12)
            ->assertJsonPath('data.orders.data.0.id', $secondOrder->id)
            ->assertJsonPath('data.orders.data.0.customer.name', 'Grace')
            ->assertJsonPath('data.orders.data.0.customer.surname', 'Hopper')
            ->assertJsonPath('data.orders.data.0.customer.email', 'grace@example.test')
            ->assertJsonPath('data.orders.data.0.items_count', 1)
            ->assertJsonPath('data.orders.data.1.id', $firstOrder->id);

        $this->assertArrayNotHasKey('password', $response->json('data.orders.data.0.customer'));
    }

    public function test_admin_can_retrieve_order_details_using_item_snapshots(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer', [
            'name' => 'Ada',
            'surname' => 'Lovelace',
            'email' => 'ada@example.test',
        ]);
        $product = $this->createProduct([
            'title' => 'Snapshot title',
            'price' => '6.75',
        ]);
        $order = $this->createOrder($customer, $product, [
            'total_amount' => '13.50',
        ], 2);

        $product->delete();

        $this->actingAs($admin)
            ->getJson("/api/v1/admin/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.order.id', $order->id)
            ->assertJsonPath('data.order.customer.name', 'Ada')
            ->assertJsonPath('data.order.customer.email', 'ada@example.test')
            ->assertJsonPath('data.order.total_amount', '13.50')
            ->assertJsonPath('data.order.status', Order::STATUS_PENDING)
            ->assertJsonPath('data.order.items.0.product_id', null)
            ->assertJsonPath('data.order.items.0.product_title', 'Snapshot title')
            ->assertJsonPath('data.order.items.0.product_price', '6.75')
            ->assertJsonPath('data.order.items.0.quantity', 2)
            ->assertJsonPath('data.order.items.0.subtotal', '13.50')
            ->assertJsonStructure([
                'data' => [
                    'order' => ['created_at', 'updated_at'],
                ],
            ]);
    }

    public function test_admin_can_filter_orders_by_status(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $product = $this->createProduct();
        $this->createOrder($customer, $product);
        $processingOrder = $this->createOrder($customer, $product, [
            'status' => Order::STATUS_PROCESSING,
        ]);
        $this->createOrder($customer, $product, [
            'status' => Order::STATUS_PAID,
        ]);

        $response = $this->actingAs($admin)
            ->getJson('/api/v1/admin/orders?status=processing');

        $response->assertOk()
            ->assertJsonPath('data.orders.total', 1)
            ->assertJsonPath('data.orders.data.0.id', $processingOrder->id)
            ->assertJsonPath('data.orders.data.0.status', Order::STATUS_PROCESSING);
    }

    public function test_admin_can_search_orders_by_customer_fields_and_order_id(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer', [
            'name' => 'Ada',
            'surname' => 'Lovelace',
            'email' => 'ada@example.test',
        ]);
        $otherCustomer = $this->createUser('customer', [
            'name' => 'Grace',
            'surname' => 'Hopper',
            'email' => 'grace@example.test',
        ]);
        $product = $this->createProduct();
        $order = $this->createOrder($customer, $product);
        $this->createOrder($otherCustomer, $product);

        foreach (['Ada', 'Lovelace', 'ada@example.test', (string) $order->id] as $search) {
            $response = $this->actingAs($admin)
                ->getJson('/api/v1/admin/orders?search='.urlencode($search));

            $response->assertOk()
                ->assertJsonPath('data.orders.total', 1)
                ->assertJsonPath('data.orders.data.0.id', $order->id);
        }
    }

    public function test_admin_order_listing_supports_pagination_and_total_sorting(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $product = $this->createProduct();
        $higherTotalOrder = $this->createOrder($customer, $product, [
            'total_amount' => '25.00',
        ]);
        $lowerTotalOrder = $this->createOrder($customer, $product, [
            'total_amount' => '10.00',
        ]);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/orders?per_page=1&page=1&sort_by=total_amount&sort_direction=asc')
            ->assertOk()
            ->assertJsonPath('data.orders.total', 2)
            ->assertJsonPath('data.orders.per_page', 1)
            ->assertJsonPath('data.orders.current_page', 1)
            ->assertJsonPath('data.orders.data.0.id', $lowerTotalOrder->id);

        $this->getJson('/api/v1/admin/orders?per_page=1&page=2&sort_by=total_amount&sort_direction=asc')
            ->assertOk()
            ->assertJsonPath('data.orders.data.0.id', $higherTotalOrder->id);
    }

    public function test_admin_can_advance_order_status_without_changing_totals_or_items(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $product = $this->createProduct(['price' => '12.50']);
        $order = $this->createOrder($customer, $product, [
            'total_amount' => '37.50',
        ], 3);

        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/orders/{$order->id}/status", [
                'status' => Order::STATUS_PROCESSING,
            ])
            ->assertOk()
            ->assertJsonPath('data.order.status', Order::STATUS_PROCESSING)
            ->assertJsonPath('data.order.total_amount', '37.50')
            ->assertJsonPath('data.order.items.0.quantity', 3)
            ->assertJsonPath('data.order.items.0.subtotal', '37.50');

        $this->patchJson("/api/v1/admin/orders/{$order->id}/status", [
            'status' => Order::STATUS_PAID,
        ])->assertOk()
            ->assertJsonPath('data.order.status', Order::STATUS_PAID);

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'total_amount' => '37.50',
            'status' => Order::STATUS_PAID,
        ]);
        $this->assertDatabaseCount('order_items', 1);
        $this->assertDatabaseHas('order_items', [
            'order_id' => $order->id,
            'quantity' => 3,
            'subtotal' => '37.50',
        ]);
    }

    public function test_invalid_status_and_disallowed_transitions_are_rejected(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $product = $this->createProduct(['stock' => 8]);
        $order = $this->createOrder($customer, $product, [], 2);

        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/orders/{$order->id}/status", [
                'status' => 'refunded',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->patchJson("/api/v1/admin/orders/{$order->id}/status", [
            'status' => Order::STATUS_PAID,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => Order::STATUS_PENDING,
        ]);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 8]);
    }

    public function test_cancellation_restores_existing_product_stock_once_and_skips_deleted_products(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $availableProduct = $this->createProduct([
            'title' => 'Available product',
            'stock' => 8,
        ]);
        $deletedProduct = $this->createProduct([
            'title' => 'Deleted product snapshot',
            'stock' => 5,
        ]);
        $order = $customer->orders()->create([
            'total_amount' => '20.00',
            'status' => Order::STATUS_PROCESSING,
        ]);
        $order->items()->create([
            'product_id' => $availableProduct->id,
            'product_title' => $availableProduct->title,
            'product_price' => '5.00',
            'quantity' => 2,
            'subtotal' => '10.00',
        ]);
        $order->items()->create([
            'product_id' => $deletedProduct->id,
            'product_title' => $deletedProduct->title,
            'product_price' => '5.00',
            'quantity' => 2,
            'subtotal' => '10.00',
        ]);
        $deletedProduct->delete();

        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/orders/{$order->id}/status", [
                'status' => Order::STATUS_CANCELLED,
            ])
            ->assertOk()
            ->assertJsonPath('data.order.status', Order::STATUS_CANCELLED)
            ->assertJsonPath('data.order.items.1.product_id', null)
            ->assertJsonPath('data.order.items.1.product_title', 'Deleted product snapshot');

        $this->assertDatabaseHas('products', [
            'id' => $availableProduct->id,
            'stock' => 10,
        ]);

        $this->patchJson("/api/v1/admin/orders/{$order->id}/status", [
            'status' => Order::STATUS_CANCELLED,
        ])->assertOk();

        $this->assertDatabaseHas('products', [
            'id' => $availableProduct->id,
            'stock' => 10,
        ]);
        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'total_amount' => '20.00',
            'status' => Order::STATUS_CANCELLED,
        ]);

        $pendingProduct = $this->createProduct(['stock' => 6]);
        $pendingOrder = $this->createOrder($customer, $pendingProduct, [], 2);

        $this->patchJson("/api/v1/admin/orders/{$pendingOrder->id}/status", [
            'status' => Order::STATUS_CANCELLED,
        ])->assertOk()
            ->assertJsonPath('data.order.status', Order::STATUS_CANCELLED);

        $this->assertDatabaseHas('products', [
            'id' => $pendingProduct->id,
            'stock' => 8,
        ]);
    }

    public function test_cancellation_failure_rolls_back_all_stock_and_status_changes(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $firstProduct = $this->createProduct(['stock' => 5]);
        $secondProduct = $this->createProduct(['stock' => 7]);
        $order = $customer->orders()->create([
            'total_amount' => '20.00',
            'status' => Order::STATUS_PENDING,
        ]);
        $order->items()->create([
            'product_id' => $firstProduct->id,
            'product_title' => $firstProduct->title,
            'product_price' => '5.00',
            'quantity' => 2,
            'subtotal' => '10.00',
        ]);
        $order->items()->create([
            'product_id' => $secondProduct->id,
            'product_title' => $secondProduct->title,
            'product_price' => '5.00',
            'quantity' => 2,
            'subtotal' => '10.00',
        ]);

        $event = 'eloquent.updating: '.Product::class;
        $dispatcher = Product::getEventDispatcher();
        Event::listen($event, static function (Product $product) use ($secondProduct): void {
            if ($product->is($secondProduct)) {
                throw new RuntimeException('Simulated stock restoration failure.');
            }
        });

        try {
            $this->actingAs($admin)
                ->patchJson("/api/v1/admin/orders/{$order->id}/status", [
                    'status' => Order::STATUS_CANCELLED,
                ])
                ->assertInternalServerError();
        } finally {
            $dispatcher->forget($event);
        }

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => Order::STATUS_PENDING,
        ]);
        $this->assertDatabaseHas('products', ['id' => $firstProduct->id, 'stock' => 5]);
        $this->assertDatabaseHas('products', ['id' => $secondProduct->id, 'stock' => 7]);
    }

    public function test_paid_and_cancelled_orders_cannot_be_cancelled_or_reopened(): void
    {
        $admin = $this->createUser('admin');
        $customer = $this->createUser('customer');
        $product = $this->createProduct(['stock' => 8]);
        $paidOrder = $this->createOrder($customer, $product, [
            'status' => Order::STATUS_PAID,
        ], 2);
        $cancelledOrder = $this->createOrder($customer, $product, [
            'status' => Order::STATUS_CANCELLED,
        ], 1);

        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/orders/{$paidOrder->id}/status", [
                'status' => Order::STATUS_CANCELLED,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->patchJson("/api/v1/admin/orders/{$cancelledOrder->id}/status", [
            'status' => Order::STATUS_PROCESSING,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 8]);
    }

    public function test_missing_order_returns_not_found_for_details_and_status_updates(): void
    {
        $admin = $this->createUser('admin');

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/orders/999999')
            ->assertNotFound();

        $this->patchJson('/api/v1/admin/orders/999999/status', [
            'status' => Order::STATUS_PROCESSING,
        ])->assertNotFound();
    }

    private function createUser(string $role, array $attributes = []): User
    {
        $user = User::factory()->create([
            'surname' => 'Test',
            ...$attributes,
        ]);
        $user->forceFill(['role' => $role])->save();

        return $user;
    }

    private function createProduct(array $attributes = []): Product
    {
        return Product::query()->create([
            'title' => 'Order management product',
            'description' => 'Product description',
            'price' => '5.00',
            'stock' => 20,
            'is_active' => true,
            ...$attributes,
        ]);
    }

    private function createOrder(
        User $customer,
        Product $product,
        array $attributes = [],
        int $quantity = 1,
    ): Order {
        $subtotal = Money::fromMinorUnits(Money::toMinorUnits((string) $product->price) * $quantity);
        $order = $customer->orders()->create([
            'total_amount' => $subtotal,
            'status' => Order::STATUS_PENDING,
            ...$attributes,
        ]);

        $order->items()->create([
            'product_id' => $product->id,
            'product_title' => $product->title,
            'product_price' => $product->price,
            'quantity' => $quantity,
            'subtotal' => $subtotal,
        ]);

        return $order;
    }
}
