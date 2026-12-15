import { useEffect, useState } from 'react';

import CustomerLayout from '../../layouts/CustomerLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { useCart } from '../../contexts/CartContext.jsx';

const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});

function ProductDetailsPage() {
    const productId = Number(window.location.hash.split('/').at(-1));

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [quantity, setQuantity] = useState('1');

    const { addItem } = useCart();

    const [cartMessage, setCartMessage] = useState('');
    const [cartError, setCartError] = useState('');
    const [addingToCart, setAddingToCart] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function fetchProduct() {
            if (!Number.isInteger(productId) || productId <= 0) {
                setError('Invalid product ID.');
                setLoading(false);
                return;
            }

            setLoading(true);
            setError('');
            setProduct(null);
            setQuantity('1');

            try {
                const response = await apiRequest(
                    `/api/v1/products/${productId}`
                );

                const fetchedProduct = response?.data?.product;

                if (
                    !fetchedProduct ||
                    typeof fetchedProduct !== 'object' ||
                    Array.isArray(fetchedProduct)
                ) {
                    throw new Error('Invalid product response from server');
                }

                if (isMounted) {
                    setProduct(fetchedProduct);
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.data?.message ||
                        error.message ||
                        'Failed to load product.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchProduct();

        return () => {
            isMounted = false;
        };
    }, [productId]);

    async function handleAddToCart() {
        setCartMessage('');
        setCartError('');

        const requestedQuantity = Number(quantity);

        if (
            !Number.isInteger(requestedQuantity) ||
            requestedQuantity < 1
        ) {
            setCartError('Quantity must be a positive integer.');
            return;
        }

        if (requestedQuantity > product.stock) {
            setCartError('Requested quantity exceeds available stock.');
            return;
        }

        setAddingToCart(true);

        try {
            await addItem(product.id, requestedQuantity);

            setCartMessage(`${product.title} added to cart.`);
        } catch (error) {
            setCartError(
                error.data?.message ||
                error.message ||
                'Failed to add product to cart.'
            );
        } finally {
            setAddingToCart(false);
        }
    }

    if (loading) {
        return (
            <CustomerLayout>
                <p>Loading product...</p>
            </CustomerLayout>
        );
    }

    if (error || !product) {
        return (
            <CustomerLayout>
                <p><a href="#/catalog">← Back to products</a></p>

                <p role="alert" className="error-message">
                    {error || 'Product not found.'}
                </p>
            </CustomerLayout>
        );
    }

    return (
        <CustomerLayout>
            <p><a href="#/catalog">← Back to products</a></p>

            <section className="product-detail">
                <div className="product-image detail-image">
                    {product.image_url ? (
                        <img
                            src={product.image_url}
                            alt={product.title}
                        />
                    ) : (
                        'Product image'
                    )}
                </div>

                <div className="product-detail-content">
                    <h1>{product.title}</h1>

                    <p className="product-price detail-price">
                        {currencyFormatter.format(Number(product.price))}
                    </p>

                    <p>{product.description}</p>

                    <p className={
                        product.stock > 0
                            ? 'stock-available'
                            : 'stock-unavailable'
                    }>
                        {product.stock > 0
                            ? `${product.stock} in stock`
                            : 'Out of stock'}
                    </p>

                    <div className="detail-actions">
                        <div className="form-field quantity-field">
                            <label htmlFor="product-quantity">
                                Quantity
                            </label>

                            <input
                                id="product-quantity"
                                type="number"
                                min="1"
                                max={product.stock}
                                step="1"
                                value={quantity}
                                onChange={(event) => {
                                    setQuantity(event.target.value);
                                    setCartError('');
                                }}
                                disabled={
                                    product.stock === 0 || addingToCart
                                }
                            />
                        </div>

                        <button
                            type="button"
                            disabled={product.stock === 0 || addingToCart}
                            onClick={handleAddToCart}
                        >
                            {addingToCart
                                ? 'Adding...'
                                : 'Add to Cart'}
                        </button>
                    </div>

                    {cartMessage && (
                        <p role="status">{cartMessage}</p>
                    )}

                    {cartError && (
                        <p role="alert" className="error-message">
                            {cartError}
                        </p>
                    )}
                </div>
            </section>
        </CustomerLayout>
    );
}

export default ProductDetailsPage;