import { useEffect, useState } from 'react';

import CustomerLayout from '../../layouts/CustomerLayout.jsx';
import { useCart } from '../../contexts/CartContext.jsx';
import { apiRequest } from '../../services/api.js';

const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});

function CartPage() {
    const { cart, loading, error, refreshCart } = useCart();

    const [quantities, setQuantities] = useState({});
    const [actionError, setActionError] = useState('');
    const [actionMessage, setActionMessage] = useState('');
    const [processingItem, setProcessingItem] = useState(null);

    useEffect(() => {
        refreshCart().catch(() => {});
    }, [refreshCart]);

    const cartItems = cart?.items ?? [];

    const cartTotal = cart?.total ??
        cart?.total_amount ??
        cartItems.reduce(
            (total, item) => total + Number(item.subtotal),
            0
        );

    async function handleUpdateQuantity(item) {
        const newQuantity = Number(
            quantities[item.id] ?? item.quantity
        );

        if (!Number.isInteger(newQuantity) || newQuantity < 1) {
            setActionError('Quantity must be a positive integer.');
            return;
        }

        if (
            item.product?.stock !== undefined &&
            newQuantity > Number(item.product.stock)
        ) {
            setActionError('Requested quantity exceeds available stock.');
            return;
        }

        if (newQuantity === Number(item.quantity)) {
            return;
        }

        setActionError('');
        setActionMessage('');
        setProcessingItem(item.id);

        try {
            await apiRequest(`/api/v1/cart/items/${item.id}`, {
                method: 'PATCH',
                body: {
                    quantity: newQuantity,
                },
            });

            await refreshCart();

            setQuantities((previous) => {
                const updated = { ...previous };
                delete updated[item.id];
                return updated;
            });

            setActionMessage('Cart updated successfully.');
        } catch (error) {
            setActionError(
                error.data?.message ||
                error.message ||
                'Failed to update cart item.'
            );
        } finally {
            setProcessingItem(null);
        }
    }

    async function handleRemoveItem(itemId) {
        setActionError('');
        setActionMessage('');
        setProcessingItem(itemId);

        try {
            await apiRequest(`/api/v1/cart/items/${itemId}`, {
                method: 'DELETE',
            });

            await refreshCart();

            setQuantities((previous) => {
                const updated = { ...previous };
                delete updated[itemId];
                return updated;
            });

            setActionMessage('Product removed from cart.');
        } catch (error) {
            setActionError(
                error.data?.message ||
                error.message ||
                'Failed to remove product.'
            );
        } finally {
            setProcessingItem(null);
        }
    }

    if (loading) {
        return (
            <CustomerLayout>
                <p>Loading your cart...</p>
            </CustomerLayout>
        );
    }

    return (
        <CustomerLayout>
            <div className="page-heading">
                <h1>Your cart</h1>
            </div>

            {error && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            {actionError && (
                <p role="alert" className="error-message">
                    {actionError}
                </p>
            )}

            {actionMessage && (
                <p role="status">
                    {actionMessage}
                </p>
            )}

            {cartItems.length === 0 ? (
                <div className="panel">
                    <p>Your cart is empty.</p>
                    <a href="#/catalog" className="button-link">
                        Continue shopping
                    </a>
                </div>
            ) : (
                <div className="panel">
                    {cartItems.map((item) => {
                        const product = item.product;

                        return (
                            <div className="cart-row" key={item.id}>
                                <div className="cart-product">
                                    <div className="product-image cart-image">
                                        {product?.image_url ? (
                                            <img
                                                src={product.image_url}
                                                alt={product.title}
                                            />
                                        ) : (
                                            'Image'
                                        )}
                                    </div>

                                    <div>
                                        <h2>{product?.title}</h2>

                                        <p>
                                            {currencyFormatter.format(
                                                Number(product?.price ?? 0)
                                            )} each
                                        </p>

                                        <p>
                                            Subtotal:{' '}
                                            {currencyFormatter.format(
                                                Number(item.subtotal)
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="cart-edit">
                                    <label htmlFor={`quantity-${item.id}`}>
                                        Quantity
                                    </label>

                                    <input
                                        id={`quantity-${item.id}`}
                                        type="number"
                                        min="1"
                                        max={product?.stock}
                                        value={
                                            quantities[item.id] ??
                                            item.quantity
                                        }
                                        disabled={processingItem === item.id}
                                        onChange={(event) => {
                                            setQuantities((previous) => ({
                                                ...previous,
                                                [item.id]: event.target.value,
                                            }));
                                        }}
                                        onBlur={() => {
                                            handleUpdateQuantity(item);
                                        }}
                                    />

                                    <button
                                        className="button-secondary"
                                        type="button"
                                        disabled={processingItem === item.id}
                                        onClick={() => handleRemoveItem(item.id)}
                                    >
                                        {processingItem === item.id
                                            ? 'Processing...'
                                            : 'Remove'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}

                    <div className="cart-total">
                        <span>Cart total</span>

                        <strong>
                            {currencyFormatter.format(Number(cartTotal))}
                        </strong>
                    </div>

                    <a className="button-link" href="#/checkout">
                        Proceed to Checkout
                    </a>
                </div>
            )}
        </CustomerLayout>
    );
}

export default CartPage;