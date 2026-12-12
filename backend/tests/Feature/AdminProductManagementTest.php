<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Tests\Support\AlwaysEnforceCsrfToken;
use Tests\TestCase;

class AdminProductManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_complete_the_cookie_csrf_login_flow_before_product_creation(): void
    {
        Storage::fake('public');
        config(['sanctum.middleware.validate_csrf_token' => AlwaysEnforceCsrfToken::class]);

        $admin = $this->createUserWithRole('admin');
        $sessionCookieName = config('session.cookie');
        $origin = 'http://localhost:5173';

        $csrfResponse = $this->get('/sanctum/csrf-cookie', ['Origin' => $origin]);
        $csrfResponse->assertNoContent();

        $initialSessionId = $csrfResponse->getCookie($sessionCookieName)?->getValue();
        $initialXsrfCookie = $csrfResponse->getCookie('XSRF-TOKEN', false)?->getValue();

        $this->assertNotEmpty($initialSessionId);
        $this->assertNotEmpty($initialXsrfCookie);

        $loginResponse = $this->withCookie($sessionCookieName, $initialSessionId)
            ->post('/api/v1/login', [
                'email' => $admin->email,
                'password' => 'password',
            ], [
                'Origin' => $origin,
                'X-XSRF-TOKEN' => rawurldecode($initialXsrfCookie),
                'Accept' => 'application/json',
            ]);

        $loginResponse->assertOk();

        $authenticatedSessionId = $loginResponse->getCookie($sessionCookieName)?->getValue();
        $authenticatedXsrfCookie = $loginResponse->getCookie('XSRF-TOKEN', false)?->getValue();

        $this->assertNotEmpty($authenticatedSessionId);
        $this->assertNotEmpty($authenticatedXsrfCookie);
        $this->assertNotSame($initialSessionId, $authenticatedSessionId);
        $this->assertNotSame($initialXsrfCookie, $authenticatedXsrfCookie);

        $this->withCookie($sessionCookieName, $authenticatedSessionId)
            ->get('/api/v1/user', ['Origin' => $origin])
            ->assertOk()
            ->assertJsonPath('email', $admin->email);

        $this->withCookie($sessionCookieName, $authenticatedSessionId)
            ->post('/api/v1/admin/products', [
                'title' => 'CSRF verified product',
                'description' => 'Product created with the rotated token',
                'image' => $this->imageUpload(),
                'price' => '12.50',
                'stock' => '3',
            ], [
                'Origin' => $origin,
                'X-XSRF-TOKEN' => rawurldecode($authenticatedXsrfCookie),
            ])
            ->assertCreated();

        $this->withCookie($sessionCookieName, $authenticatedSessionId)
            ->post('/api/v1/admin/products', [
                'title' => 'Stale token product',
                'description' => 'This request must be rejected',
                'price' => '12.50',
                'stock' => '3',
            ], [
                'Origin' => $origin,
                'X-XSRF-TOKEN' => rawurldecode($initialXsrfCookie),
            ])
            ->assertStatus(419);

        $this->assertDatabaseCount('products', 1);
    }

    public function test_admin_can_create_a_product_with_an_image(): void
    {
        Storage::fake('public');
        $admin = $this->createUserWithRole('admin');

        $response = $this->actingAs($admin)->post('/api/v1/admin/products', [
            'title' => 'Test product',
            'description' => 'Product description',
            'image' => $this->imageUpload(),
            'price' => '19.99',
            'stock' => '5',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.product.title', 'Test product')
            ->assertJsonPath('data.product.image_url', fn (string $url): bool => str_contains($url, '/storage/products/'));

        $product = Product::query()->firstOrFail();

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'title' => 'Test product',
            'image' => $product->image,
        ]);
        Storage::disk('public')->assertExists($product->image);
        $this->assertSame(
            Storage::disk('public')->url($product->image),
            $response->json('data.product.image_url'),
        );
    }

    public function test_guests_and_customers_cannot_create_products_and_invalid_data_is_rejected(): void
    {
        $payload = [
            'title' => 'Test product',
            'description' => 'Product description',
            'price' => '19.99',
            'stock' => '5',
        ];

        $this->post('/api/v1/admin/products', $payload)->assertUnauthorized();

        $customer = $this->createUserWithRole('customer');
        $this->actingAs($customer)
            ->post('/api/v1/admin/products', $payload)
            ->assertForbidden();

        $admin = $this->createUserWithRole('admin');
        $this->actingAs($admin)
            ->postJson('/api/v1/admin/products', [
                ...$payload,
                'price' => '-1',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['price']);

        $this->assertDatabaseCount('products', 0);
    }

    public function test_admin_can_retrieve_inactive_product_and_customers_cannot(): void
    {
        Storage::fake('public');
        $product = $this->createProduct(['is_active' => false]);

        $this->get("/api/v1/admin/products/{$product->id}")
            ->assertUnauthorized();

        $this->actingAs($this->createUserWithRole('admin'))
            ->getJson("/api/v1/admin/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.product.id', $product->id)
            ->assertJsonPath('data.product.is_active', false)
            ->assertJsonPath('data.product.image_url', Storage::disk('public')->url($product->image));

        $this->actingAs($this->createUserWithRole('customer'))
            ->get("/api/v1/admin/products/{$product->id}")
            ->assertForbidden();
    }

    public function test_admin_receives_not_found_for_a_missing_product(): void
    {
        $this->actingAs($this->createUserWithRole('admin'))
            ->getJson('/api/v1/admin/products/999999')
            ->assertNotFound();
    }

    public function test_admin_can_partially_update_product_without_replacing_its_image_via_method_spoofing(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $previousImagePath = $product->image;

        $response = $this->actingAs($this->createUserWithRole('admin'))
            ->post("/api/v1/admin/products/{$product->id}", [
                '_method' => 'PUT',
                'title' => 'Updated title',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.product.title', 'Updated title')
            ->assertJsonPath('data.product.image_url', Storage::disk('public')->url($previousImagePath));

        $product->refresh();
        $this->assertSame('Updated title', $product->title);
        $this->assertSame($previousImagePath, $product->image);
        Storage::disk('public')->assertExists($previousImagePath);
    }

    public function test_replacing_product_image_deletes_the_previous_file_after_successful_update(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $previousImagePath = $product->image;

        $response = $this->actingAs($this->createUserWithRole('admin'))
            ->post("/api/v1/admin/products/{$product->id}", [
                '_method' => 'PUT',
                'image' => $this->imageUpload(),
            ]);

        $response->assertOk();
        $product->refresh();

        $this->assertNotSame($previousImagePath, $product->image);
        Storage::disk('public')->assertExists($product->image);
        Storage::disk('public')->assertMissing($previousImagePath);
        $this->assertSame(
            Storage::disk('public')->url($product->image),
            $response->json('data.product.image_url'),
        );
    }

    public function test_failed_product_update_validation_preserves_existing_data_and_image(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $previousImagePath = $product->image;

        $this->actingAs($this->createUserWithRole('admin'))
            ->patchJson("/api/v1/admin/products/{$product->id}", [
                'title' => 'A changed title',
                'price' => '-1',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['price']);

        $product->refresh();
        $this->assertSame('Test product', $product->title);
        $this->assertSame('19.99', $product->price);
        $this->assertSame($previousImagePath, $product->image);
        Storage::disk('public')->assertExists($previousImagePath);
    }

    public function test_failed_database_update_removes_the_new_image_and_preserves_the_previous_one(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $previousImagePath = $product->image;
        $event = 'eloquent.updating: '.Product::class;
        $dispatcher = Product::getEventDispatcher();
        Event::listen($event, static function (): never {
            throw new RuntimeException('Simulated product update failure.');
        });

        try {
            $this->actingAs($this->createUserWithRole('admin'))
                ->post("/api/v1/admin/products/{$product->id}", [
                    '_method' => 'PUT',
                    'image' => $this->imageUpload(),
                ])
                ->assertInternalServerError();
        } finally {
            $dispatcher->forget($event);
        }

        $product->refresh();
        $this->assertSame($previousImagePath, $product->image);
        Storage::disk('public')->assertExists($previousImagePath);
        $this->assertSame([$previousImagePath], Storage::disk('public')->allFiles('products'));
    }

    public function test_deleting_a_product_deactivates_it_and_preserves_historical_order_items(): void
    {
        $customer = $this->createUserWithRole('customer');
        $product = $this->createProduct();
        $order = Order::query()->forceCreate([
            'user_id' => $customer->id,
            'total_amount' => '39.98',
            'status' => 'paid',
        ]);
        $orderItem = OrderItem::query()->forceCreate([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'product_title' => $product->title,
            'product_price' => $product->price,
            'quantity' => 2,
            'subtotal' => '39.98',
        ]);

        $this->actingAs($this->createUserWithRole('admin'))
            ->deleteJson("/api/v1/admin/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('message', 'Product deactivated successfully')
            ->assertJsonPath('data.product.is_active', false);

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'is_active' => false,
        ]);
        $this->assertDatabaseHas('order_items', [
            'id' => $orderItem->id,
            'product_id' => $product->id,
            'product_title' => $product->title,
        ]);
    }

    private function createProduct(array $attributes = []): Product
    {
        Storage::fake('public');
        $image = $this->imageUpload();
        $imagePath = $image->store('products', 'public');

        return Product::query()->create([
            'title' => 'Test product',
            'description' => 'Product description',
            'image' => $imagePath,
            'price' => '19.99',
            'stock' => 5,
            'is_active' => true,
            ...$attributes,
        ]);
    }

    private function createUserWithRole(string $role): User
    {
        $user = User::factory()->create([
            'surname' => ucfirst($role),
        ]);

        $user->forceFill(['role' => $role])->save();

        return $user;
    }

    private function imageUpload(): UploadedFile
    {
        $image = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l58AAAAASUVORK5CYII=',
            true,
        );

        $this->assertNotFalse($image);

        return UploadedFile::fake()->createWithContent('product.png', $image);
    }
}
