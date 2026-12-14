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
    const [quantity, setQuantity] = useState(1);

	const {addItem, error: cartError} = useCart(); 
	const [cartMessage, setCartMessage] = useState('');
	
	async function handleAddToCart(product) {
		setCartMessage('');

		try {
			await addItem(product.id, quantity);

			setCartMessage(`${product.title} added to cart.`);
			setTimeout(() => {
				setCartMessage('');
			}, 3000);
		} catch (error) {
			console.error('Failed to add product:', error);
		}
	}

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
            setQuantity(1);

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

    function handleQuantityChange(event) {
        const value = Number(event.target.value);

        if (
            Number.isInteger(value) &&
            value >= 1 &&
            value <= product.stock
        ) {
            setQuantity(value);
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
                                value={quantity}
                                onChange={handleQuantityChange}
                                disabled={product.stock === 0}
                            />
                        </div>

						
                        <button
                            type="button"
                            disabled={product.stock === 0}
							onClick={() => handleAddToCart(product)}
                        >
                            Add to Cart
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