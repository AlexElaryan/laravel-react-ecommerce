<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CartApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    public function test_guest_cannot_access_the_cart(): void
    {
        $this->get('/api/v1/cart')->assertUnauthorized();
        $this->postJson('/api/v1/cart/items', [
            'product_id' => 1,
            'quantity' => 1,
        ])->assertUnauthorized();
    }

    public function test_customer_retrieves_only_their_own_cart(): void
    {
        $customer = $this->createUserWithRole('customer');
        $otherCustomer = $this->createUserWithRole('customer');
        $ownProduct = $this->createProduct();
        $otherProduct = $this->createProduct(['title' => 'Other customer product']);
        $ownItem = $this->addCartItem($customer, $ownProduct, 2);
        $this->addCartItem($otherCustomer, $otherProduct, 3);

        $this->actingAs($customer)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.cart.id', $ownItem->cart_id)
            ->assertJsonPath('data.cart.total_amount', '25.00')
            ->assertJsonPath('data.cart.items.0.quantity', 2)
            ->assertJsonPath('data.cart.items.0.subtotal', '25.00')
            ->assertJsonPath('data.cart.items.0.product.title', $ownProduct->title)
            ->assertJsonPath('data.cart.items.0.product.price', '12.50')
            ->assertJsonPath('data.cart.items.0.product.stock', 10)
            ->assertJsonPath('data.cart.items.0.product.image_url', Storage::disk('public')->url($ownProduct->image));
    }

    public function test_customer_with_no_cart_receives_an_empty_cart_without_creating_one(): void
    {
        $customer = $this->createUserWithRole('customer');

        $this->actingAs($customer)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.cart.id', null)
            ->assertJsonPath('data.cart.items', [])
            ->assertJsonPath('data.cart.total_amount', '0.00');

        $this->assertDatabaseCount('carts', 0);
    }

    public function test_customer_can_add_a_product_and_adding_it_again_increments_quantity(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'quantity' => 2,
                'price' => '0.01',
                'total_amount' => '0.02',
            ])
            ->assertCreated()
            ->assertJsonPath('data.cart.items.0.quantity', 2)
            ->assertJsonPath('data.cart.items.0.subtotal', '25.00')
            ->assertJsonPath('data.cart.total_amount', '25.00');

        $this->postJson('/api/v1/cart/items', [
            'product_id' => $product->id,
            'quantity' => 3,
        ])
            ->assertCreated()
            ->assertJsonPath('data.cart.items.0.quantity', 5)
            ->assertJsonPath('data.cart.items.0.subtotal', '62.50')
            ->assertJsonPath('data.cart.total_amount', '62.50');

        $this->assertDatabaseCount('cart_items', 1);
        $this->assertDatabaseHas('cart_items', [
            'cart_id' => $customer->cart()->value('id'),
            'product_id' => $product->id,
            'quantity' => 5,
        ]);
    }

    public function test_cart_total_uses_the_current_product_price(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $this->addCartItem($customer, $product, 2);

        $product->update(['price' => '15.00']);

        $this->actingAs($customer)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.cart.items.0.product.price', '15.00')
            ->assertJsonPath('data.cart.items.0.subtotal', '30.00')
            ->assertJsonPath('data.cart.total_amount', '30.00');
    }

    public function test_inactive_products_cannot_be_added_to_a_cart(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct(['is_active' => false]);

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'quantity' => 1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['product_id']);

        $this->assertDatabaseCount('cart_items', 0);
    }

    public function test_out_of_stock_products_and_quantities_over_stock_are_rejected(): void
    {
        $customer = $this->createUserWithRole('customer');
        $outOfStockProduct = $this->createProduct(['stock' => 0]);
        $limitedProduct = $this->createProduct(['stock' => 2]);

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $outOfStockProduct->id,
                'quantity' => 1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->postJson('/api/v1/cart/items', [
            'product_id' => $limitedProduct->id,
            'quantity' => 3,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->assertDatabaseCount('cart_items', 0);
    }

    public function test_adding_or_updating_cannot_raise_quantity_above_stock(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct(['stock' => 5]);

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'quantity' => 4,
            ])
            ->assertCreated();

        $cartItem = $customer->cart->items()->firstOrFail();

        $this->postJson('/api/v1/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->patchJson("/api/v1/cart/items/{$cartItem->id}", [
            'quantity' => 6,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->assertDatabaseHas('cart_items', [
            'id' => $cartItem->id,
            'quantity' => 4,
        ]);
    }

    public function test_customer_can_update_a_cart_item_quantity(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $cartItem = $this->addCartItem($customer, $product, 1);

        $this->actingAs($customer)
            ->patchJson("/api/v1/cart/items/{$cartItem->id}", [
                'quantity' => 3,
            ])
            ->assertOk()
            ->assertJsonPath('data.cart.items.0.quantity', 3)
            ->assertJsonPath('data.cart.items.0.subtotal', '37.50')
            ->assertJsonPath('data.cart.total_amount', '37.50');
    }

    public function test_customer_cannot_update_or_remove_another_customers_cart_item(): void
    {
        $customer = $this->createUserWithRole('customer');
        $otherCustomer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $otherCartItem = $this->addCartItem($otherCustomer, $product, 1);

        $this->actingAs($customer)
            ->patchJson("/api/v1/cart/items/{$otherCartItem->id}", [
                'quantity' => 2,
            ])
            ->assertForbidden();

        $this->deleteJson("/api/v1/cart/items/{$otherCartItem->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('cart_items', [
            'id' => $otherCartItem->id,
            'quantity' => 1,
        ]);
    }

    public function test_customer_can_remove_a_cart_item(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $cartItem = $this->addCartItem($customer, $product, 2);

        $this->actingAs($customer)
            ->deleteJson("/api/v1/cart/items/{$cartItem->id}")
            ->assertOk()
            ->assertJsonPath('data.cart.items', [])
            ->assertJsonPath('data.cart.total_amount', '0.00');

        $this->assertDatabaseMissing('cart_items', ['id' => $cartItem->id]);
    }

    public function test_customer_can_clear_their_cart_without_deleting_the_cart(): void
    {
        $customer = $this->createUserWithRole('customer');
        $firstProduct = $this->createProduct();
        $secondProduct = $this->createProduct(['title' => 'Second product']);
        $otherCustomer = $this->createUserWithRole('customer');
        $otherCustomersProduct = $this->createProduct(['title' => 'Other customer product']);
        $firstItem = $this->addCartItem($customer, $firstProduct, 1);
        $this->addCartItem($customer, $secondProduct, 2);
        $otherCustomerItem = $this->addCartItem($otherCustomer, $otherCustomersProduct, 1);

        $this->actingAs($customer)
            ->deleteJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.cart.id', $firstItem->cart_id)
            ->assertJsonPath('data.cart.items', [])
            ->assertJsonPath('data.cart.total_amount', '0.00');

        $this->assertDatabaseHas('carts', ['id' => $firstItem->cart_id]);
        $this->assertDatabaseCount('cart_items', 1);
        $this->assertDatabaseHas('cart_items', ['id' => $otherCustomerItem->id]);
    }

    public function test_deleting_a_product_cascades_its_cart_item_using_the_existing_schema(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $cartItem = $this->addCartItem($customer, $product, 1);

        $product->delete();

        $this->actingAs($customer)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.cart.items', [])
            ->assertJsonPath('data.cart.total_amount', '0.00');

        $this->assertDatabaseMissing('cart_items', ['id' => $cartItem->id]);
    }

    public function test_admin_cannot_use_customer_cart_endpoints(): void
    {
        $admin = $this->createUserWithRole('admin');
        $product = $this->createProduct();
        $cartItem = $this->addCartItem($admin, $product, 1);

        $this->actingAs($admin)
            ->getJson('/api/v1/cart')
            ->assertForbidden();

        $this->postJson('/api/v1/cart/items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ])->assertForbidden();

        $this->patchJson("/api/v1/cart/items/{$cartItem->id}", [
            'quantity' => 2,
        ])->assertForbidden();

        $this->deleteJson("/api/v1/cart/items/{$cartItem->id}")
            ->assertForbidden();

        $this->deleteJson('/api/v1/cart')
            ->assertForbidden();
    }

    public function test_invalid_cart_item_data_returns_validation_errors(): void
    {
        $customer = $this->createUserWithRole('customer');

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', [
                'product_id' => 999999,
                'quantity' => 0,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['product_id', 'quantity']);

        $this->postJson('/api/v1/cart/items', [
            'product_id' => 'not-an-id',
            'quantity' => 'many',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['product_id', 'quantity']);

        $product = $this->createProduct();
        $cartItem = $this->addCartItem($customer, $product, 1);

        $this->patchJson("/api/v1/cart/items/{$cartItem->id}", [
            'quantity' => 0,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);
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
        Storage::disk('public')->put('products/test-product.png', 'image');

        return Product::query()->create([
            'title' => 'Test product',
            'description' => 'Product description',
            'image' => 'products/test-product.png',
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
}
