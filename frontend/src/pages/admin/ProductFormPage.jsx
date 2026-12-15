import { useEffect, useState } from 'react';

import FormInput from '../../components/FormInput.jsx';
import AdminLayout from '../../layouts/AdminLayout.jsx';
import { apiRequest } from '../../services/api.js';

const INITIAL_FORM = {
    title: '',
    description: '',
    price: '',
    stock: '',
    is_active: true,
};

function ProductFormPage() {
    const isEditing = window.location.hash.includes('/edit/');
    const productId = Number(window.location.hash.split('/').at(-1));

    const [product, setProduct] = useState(null);
    const [formValues, setFormValues] = useState(INITIAL_FORM);
    const [selectedImage, setSelectedImage] = useState(null);

    const [loading, setLoading] = useState(isEditing);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        let isMounted = true;

        async function fetchProduct() {
            if (!isEditing) {
                setLoading(false);
                return;
            }

            if (!Number.isInteger(productId) || productId <= 0) {
                setError('Invalid product ID.');
                setLoading(false);
                return;
            }

            try {
                const response = await apiRequest(
                    `/api/v1/admin/products/${productId}`
                );

                const fetchedProduct =
                    response?.data?.product ??
                    response?.data?.data ??
                    response?.data;

                if (
                    !fetchedProduct ||
                    typeof fetchedProduct !== 'object' ||
                    Array.isArray(fetchedProduct)
                ) {
                    throw new Error('Invalid product response from server');
                }

                if (isMounted) {
                    setProduct(fetchedProduct);

                    setFormValues({
                        title: fetchedProduct.title ?? '',
                        description: fetchedProduct.description ?? '',
                        price: fetchedProduct.price ?? '',
                        stock: String(fetchedProduct.stock ?? ''),
                        is_active: Boolean(fetchedProduct.is_active),
                    });
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.data?.message ||
                        error.message ||
                        'Failed to retrieve product.'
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
    }, [isEditing, productId]);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormValues((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: [],
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setFieldErrors({});
        setSaving(true);

        const formData = new FormData();

        formData.append('title', formValues.title);
        formData.append('description', formValues.description);
        formData.append('price', formValues.price);
        formData.append('stock', formValues.stock);
        formData.append('is_active', formValues.is_active ? '1' : '0');

        if (selectedImage) {
            formData.append('image', selectedImage);
        }

        try {
            if (isEditing) {
                formData.append('_method', 'PATCH');

                await apiRequest(
                    `/api/v1/admin/products/${productId}`,
                    {
                        method: 'POST',
                        body: formData,
                    }
                );
            } else {
                await apiRequest('/api/v1/admin/products', {
                    method: 'POST',
                    body: formData,
                });
            }

            window.location.hash = '/admin/products';
        } catch (error) {
            setError(
                error.data?.message ||
                error.message ||
                'Failed to save product.'
            );

            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }
        } finally {
            setSaving(false);
        }
    }

    function getFieldError(field) {
        return fieldErrors[field]?.[0] || '';
    }

    if (loading) {
        return (
            <AdminLayout>
                <p>Loading product...</p>
            </AdminLayout>
        );
    }

    if (error && isEditing && !product) {
        return (
            <AdminLayout>
                <p>
                    <a href="#/admin/products">← Back to products</a>
                </p>

                <p role="alert" className="error-message">
                    {error}
                </p>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <p>
                <a href="#/admin/products">← Back to products</a>
            </p>

            <section className="form-panel panel">
                <h1>{isEditing ? 'Edit product' : 'Add product'}</h1>

                <form onSubmit={handleSubmit}>
                    <FormInput
                        id="title"
                        name="title"
                        label="Title"
                        value={formValues.title}
                        onChange={handleChange}
                        required
                    />
                    {getFieldError('title') && (
                        <p className="error-message">
                            {getFieldError('title')}
                        </p>
                    )}

                    <div className="form-field">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            rows="4"
                            value={formValues.description}
                            onChange={handleChange}
                            required
                        />
                        {getFieldError('description') && (
                            <p className="error-message">
                                {getFieldError('description')}
                            </p>
                        )}
                    </div>

                    <div className="form-grid">
                        <div>
                            <FormInput
                                id="price"
                                name="price"
                                label="Price"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={formValues.price}
                                onChange={handleChange}
                                required
                            />
                            {getFieldError('price') && (
                                <p className="error-message">
                                    {getFieldError('price')}
                                </p>
                            )}
                        </div>

                        <div>
                            <FormInput
                                id="stock"
                                name="stock"
                                label="Stock"
                                type="number"
                                min="0"
                                step="1"
                                value={formValues.stock}
                                onChange={handleChange}
                                required
                            />
                            {getFieldError('stock') && (
                                <p className="error-message">
                                    {getFieldError('stock')}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="form-field">
                        <label htmlFor="image">Product image</label>

                        {product?.image_url && !selectedImage && (
                            <div>
                                <p className="muted-text">
                                    Current product image:
                                </p>
                                <img
                                    src={product.image_url}
                                    alt={product.title}
                                    width="120"
                                />
                            </div>
                        )}

                        <input
                            id="image"
                            name="image"
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                                setSelectedImage(
                                    event.target.files?.[0] ?? null
                                );
                                setFieldErrors((previous) => ({
                                    ...previous,
                                    image: [],
                                }));
                            }}
                        />

                        {selectedImage && (
                            <p className="muted-text">
                                Selected: {selectedImage.name}
                            </p>
                        )}

                        {getFieldError('image') && (
                            <p className="error-message">
                                {getFieldError('image')}
                            </p>
                        )}
                    </div>

                    <label className="checkbox-field">
                        <input
                            type="checkbox"
                            checked={formValues.is_active}
                            onChange={(event) => {
                                setFormValues((previous) => ({
                                    ...previous,
                                    is_active: event.target.checked,
                                }));
                            }}
                        />
                        Active product
                    </label>

                    {error && (
                        <p role="alert" className="error-message">
                            {error}
                        </p>
                    )}

                    <button type="submit" disabled={saving}>
                        {saving
                            ? 'Saving...'
                            : isEditing
                                ? 'Save Changes'
                                : 'Create Product'}
                    </button>
                </form>
            </section>
        </AdminLayout>
    );
}

export default ProductFormPage;