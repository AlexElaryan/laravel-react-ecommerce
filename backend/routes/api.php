<?php

use App\Http\Controllers\Api\V1\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\V1\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    })->middleware('auth:sanctum');

    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::prefix('/admin')
        ->middleware(['auth:sanctum', 'role:admin'])
        ->group(function () {
            Route::get('/products', [AdminProductController::class, 'index']);
            Route::post('/products', [AdminProductController::class, 'store']);
            Route::get('/products/{product}', [AdminProductController::class, 'show'])->whereNumber('product');
            Route::match(['put', 'patch'], '/products/{product}', [AdminProductController::class, 'update'])
                ->whereNumber('product');
            Route::delete('/products/{product}', [AdminProductController::class, 'destroy'])->whereNumber('product');
            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::get('/orders/{order}', [AdminOrderController::class, 'show'])->whereNumber('order');
            Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus'])
                ->whereNumber('order');
        });
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{product}', [ProductController::class, 'show'])
        ->whereNumber('product');

    Route::prefix('cart')
        ->middleware(['auth:sanctum', 'role:customer'])
        ->group(function () {
            Route::get('/', [CartController::class, 'show']);
            Route::post('/items', [CartController::class, 'store']);
            Route::patch('/items/{id}', [CartController::class, 'update'])->whereNumber('id');
            Route::delete('/items/{id}', [CartController::class, 'destroy'])->whereNumber('id');
            Route::delete('/', [CartController::class, 'clear']);
        });

    Route::prefix('orders')
        ->middleware(['auth:sanctum', 'role:customer'])
        ->group(function () {
            Route::post('/', [OrderController::class, 'store']);
            Route::get('/', [OrderController::class, 'index']);
            Route::get('/{order}', [OrderController::class, 'show'])->whereNumber('order');
        });
});
