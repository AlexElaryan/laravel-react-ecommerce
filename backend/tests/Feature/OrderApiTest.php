<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use RuntimeException;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_customer_order_endpoints(): void
    {
        $this->get('/api/v1/orders')->assertUnauthorized();
        $this->postJson('/api/v1/orders')->assertUnauthorized();
        $this->get('/api/v1/orders/1')->assertUnauthorized();
    }

    public function test_customer_can_checkout_and_order_uses_current_database_values(): void
    {
        $customer = $this->createUserWithRole('customer');
        $firstProduct = $this->createProduct([
            'title' => 'First product',
            'price' => '12.50',
            'stock' => 10,
        ]);
        $secondProduct = $this->createProduct([
            'title' => 'Second product',
            'price' => '8.00',
            'stock' => 5,
        ]);
        $this->addCartItem($customer, $firstProduct, 2);
        $this->addCartItem($customer, $secondProduct, 3);

        $response = $this->actingAs($customer)
            ->postJson('/api/v1/orders', [
                'total_amount' => '0.01',
                'items' => [
                    ['product_id' => $firstProduct->id, 'quantity' => 999],
                ],
            ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.order.status', 'pending')
            ->assertJsonPath('data.order.total_amount', '49.00')
            ->assertJsonPath('data.order.items.0.product_id', $firstProduct->id)
            ->assertJsonPath('data.order.items.0.product_title', 'First product')
            ->assertJsonPath('data.order.items.0.product_price', '12.50')
            ->assertJsonPath('data.order.items.0.quantity', 2)
            ->assertJsonPath('data.order.items.0.subtotal', '25.00')
            ->assertJsonPath('data.order.items.1.product_title', 'Second product')
            ->assertJsonPath('data.order.items.1.subtotal', '24.00');

        $orderId = $response->json('data.order.id');
        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'user_id' => $customer->id,
            'total_amount' => '49.00',
            'status' => 'pending',
        ]);
        $this->assertDatabaseHas('products', [
            'id' => $firstProduct->id,
            'stock' => 8,
        ]);
        $this->assertDatabaseHas('products', [
            'id' => $secondProduct->id,
            'stock' => 2,
        ]);
        $this->assertDatabaseCount('order_items', 2);
        $this->assertDatabaseCount('cart_items', 0);
        $this->assertDatabaseHas('carts', ['user_id' => $customer->id]);
    }

    public function test_checkout_rejects_an_empty_cart(): void
    {
        $customer = $this->createUserWithRole('customer');

        $this->actingAs($customer)
            ->postJson('/api/v1/orders')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cart']);

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('carts', 0);
    }

    public function test_inactive_product_prevents_checkout_without_changing_cart_or_stock(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct([
            'is_active' => false,
            'stock' => 4,
        ]);
        $cartItem = $this->addCartItem($customer, $product, 2);

        $this->actingAs($customer)
            ->postJson('/api/v1/orders')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cart']);

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 4]);
        $this->assertDatabaseHas('cart_items', ['id' => $cartItem->id, 'quantity' => 2]);
    }

    public function test_insufficient_stock_prevents_checkout_without_changing_cart_or_stock(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct(['stock' => 2]);
        $cartItem = $this->addCartItem($customer, $product, 3);

        $this->actingAs($customer)
            ->postJson('/api/v1/orders')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cart']);

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 2]);
        $this->assertDatabaseHas('cart_items', ['id' => $cartItem->id, 'quantity' => 3]);
    }

    public function test_database_failure_rolls_back_order_stock_changes_and_cart_clearing(): void
    {
        $customer = $this->createUserWithRole('customer');
        $firstProduct = $this->createProduct(['stock' => 5]);
        $secondProduct = $this->createProduct(['stock' => 6]);
        $this->addCartItem($customer, $firstProduct, 2);
        $this->addCartItem($customer, $secondProduct, 3);

        $event = 'eloquent.updating: '.Product::class;
        $dispatcher = Product::getEventDispatcher();
        Event::listen($event, static function (Product $product) use ($secondProduct): void {
            if ($product->is($secondProduct)) {
                throw new RuntimeException('Simulated stock update failure.');
            }
        });

        try {
            $this->actingAs($customer)
                ->postJson('/api/v1/orders')
                ->assertInternalServerError();
        } finally {
            $dispatcher->forget($event);
        }

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseHas('products', ['id' => $firstProduct->id, 'stock' => 5]);
        $this->assertDatabaseHas('products', ['id' => $secondProduct->id, 'stock' => 6]);
        $this->assertDatabaseCount('cart_items', 2);
    }

    public function test_order_item_snapshots_survive_product_edits_and_deletion(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct([
            'title' => 'Original title',
            'price' => '6.75',
            'stock' => 4,
        ]);
        $this->addCartItem($customer, $product, 2);

        $response = $this->actingAs($customer)->postJson('/api/v1/orders');
        $response->assertCreated();

        $orderItem = OrderItem::query()->firstOrFail();
        $product->update([
            'title' => 'Updated title',
            'price' => '100.00',
        ]);
        $product->delete();
        $orderItem->refresh();

        $this->assertNull($orderItem->product_id);
        $this->assertSame('Original title', $orderItem->product_title);
        $this->assertSame('6.75', $orderItem->product_price);
        $this->assertSame('13.50', $orderItem->subtotal);
        $this->assertDatabaseHas('orders', [
            'id' => $response->json('data.order.id'),
            'total_amount' => '13.50',
        ]);
    }

    public function test_customer_can_retrieve_paginated_order_history_only_for_their_account(): void
    {
        $customer = $this->createUserWithRole('customer');
        $otherCustomer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $firstOrder = $this->createOrder($customer, $product);
        $secondOrder = $this->createOrder($customer, $product);
        $otherOrder = $this->createOrder($otherCustomer, $product);

        $response = $this->actingAs($customer)
            ->getJson('/api/v1/orders?per_page=1');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.orders.total', 2)
            ->assertJsonPath('data.orders.per_page', 1)
            ->assertJsonPath('data.orders.data.0.status', 'pending')
            ->assertJsonPath('data.orders.data.0.items.0.product_title', $product->title);

        $this->assertContains(
            $response->json('data.orders.data.0.id'),
            [$firstOrder->id, $secondOrder->id],
        );
        $this->assertNotSame($otherOrder->id, $response->json('data.orders.data.0.id'));
    }

    public function test_customer_can_retrieve_their_own_order_but_not_another_customers_order(): void
    {
        $customer = $this->createUserWithRole('customer');
        $otherCustomer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $ownOrder = $this->createOrder($customer, $product);
        $otherOrder = $this->createOrder($otherCustomer, $product);

        $this->actingAs($customer)
            ->getJson("/api/v1/orders/{$ownOrder->id}")
            ->assertOk()
            ->assertJsonPath('data.order.id', $ownOrder->id)
            ->assertJsonPath('data.order.total_amount', '12.50')
            ->assertJsonPath('data.order.status', 'pending')
            ->assertJsonPath('data.order.items.0.product_title', $product->title)
            ->assertJsonPath('data.order.items.0.product_price', '12.50')
            ->assertJsonPath('data.order.items.0.quantity', 1)
            ->assertJsonPath('data.order.items.0.subtotal', '12.50');

        $this->getJson("/api/v1/orders/{$otherOrder->id}")
            ->assertNotFound();
    }

    public function test_admin_cannot_use_customer_order_endpoints(): void
    {
        $admin = $this->createUserWithRole('admin');
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $order = $this->createOrder($customer, $product);

        $this->actingAs($admin)
            ->getJson('/api/v1/orders')
            ->assertForbidden();

        $this->postJson('/api/v1/orders')
            ->assertForbidden();

        $this->getJson("/api/v1/orders/{$order->id}")
            ->assertForbidden();
    }

    private function createUserWithRole(string $role): User
    {
        $user = User::factory()->create([
            'surname' => ucfirst($role),
        ]);

        $user->forceFill(['role' => $role])->save();

        return $user;
    }

    private function createProduct(array $attributes = []): Product
    {
        return Product::query()->create([
            'title' => 'Order test product',
            'description' => 'Product description',
            'price' => '12.50',
            'stock' => 10,
            'is_active' => true,
            ...$attributes,
        ]);
    }

    private function addCartItem(User $user, Product $product, int $quantity): CartItem
    {
        $cart = $user->cart()->firstOrCreate();

        return $cart->items()->create([
            'product_id' => $product->id,
            'quantity' => $quantity,
        ]);
    }

    private function createOrder(User $user, Product $product): Order
    {
        $order = $user->orders()->create([
            'total_amount' => '12.50',
            'status' => 'pending',
        ]);

        $order->items()->create([
            'product_id' => $product->id,
            'product_title' => $product->title,
            'product_price' => $product->price,
            'quantity' => 1,
            'subtotal' => $product->price,
        ]);

        return $order;
    }
}
