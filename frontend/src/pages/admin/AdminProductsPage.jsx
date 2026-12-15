import { useEffect, useState } from 'react';

import AdminLayout from '../../layouts/AdminLayout.jsx';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { apiRequest } from '../../services/api.js';

function AdminProductsPage() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
	const [updatingProductId, setUpdatingProductId] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function fetchProducts() {
            setLoading(true);
            setError('');

            try {
                const response = await apiRequest(
                    '/api/v1/admin/products'
                );

                const productList = response?.data?.products?.data;

                if (!Array.isArray(productList)) {
                    throw new Error('Invalid products response from server');
                }

                if (isMounted) {
                    setProducts(productList);
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.data?.message ||
                        error.message ||
                        'Failed to load products.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchProducts();

        return () => {
            isMounted = false;
        };
    }, []);

	async function handleActive(product) {
		const newStatus = !product.is_active;

		setUpdatingProductId(product.id);
		setError('');

		try {
			await apiRequest(`/api/v1/admin/products/${product.id}`, {
				method: 'PATCH',
				body: {
					is_active: newStatus,
				},
			});

			setProducts((previousProducts) =>
				previousProducts.map((item) =>
					item.id === product.id
						? { ...item, is_active: newStatus }
						: item
				)
			);
		} catch (error) {
			setError(
				error.data?.message ||
				error.message ||
				'Failed to update product status.'
			);
		} finally {
			setUpdatingProductId(null);
		}
	}

    return (
        <AdminLayout>
            <div className="page-heading">
                <div>
                    <h1>Products</h1>
                    <p>Manage products in the store.</p>
                </div>

                <a
                    className="button-link"
                    href="#/admin/products/new"
                >
                    Add Product
                </a>
            </div>

            {loading && <p>Loading products...</p>}

            {error && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            {!loading && !error && products.length === 0 && (
                <p>No products found.</p>
            )}

            {!loading && !error && products.length > 0 && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Title</th>
                                <th>Price</th>
                                <th>Stock</th>
                                <th>Active</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {products.map((product) => (
                                <tr key={product.id}>
                                    <td>{product.title}</td>

                                    <td>
                                        {formatCurrency(product.price)}
                                    </td>

                                    <td>{product.stock}</td>

                                    <td>
                                        {product.is_active
                                            ? 'Active'
                                            : 'Inactive'}
                                    </td>

                                    <td className="table-actions">
                                        <a href={`#/admin/products/edit/${product.id}`}>
                                            Edit
                                        </a>

										<button
											className={`text-button ${product.is_active ? '' : 'green'}`}
											type="button"
											onClick={() => handleActive(product)}
											disabled={updatingProductId === product.id}
										>
											{updatingProductId === product.id
												? 'Updating...'
												: product.is_active
													? 'Deactivate'
													: 'Activate'}
										</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AdminLayout>
    );
}

export default AdminProductsPage;
