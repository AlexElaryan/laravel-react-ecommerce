import { useEffect, useState } from 'react';

import Pagination from '../../components/Pagination.jsx';
import ProductGrid from '../../components/ProductGrid.jsx';
import SearchBar from '../../components/SearchBar.jsx';
import CustomerLayout from '../../layouts/CustomerLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { useCart } from '../../contexts/CartContext.jsx';

const SORT_OPTIONS = {
    featured: {
        sort_by: 'created_at',
        sort_direction: 'desc',
    },
    'price-low': {
        sort_by: 'price',
        sort_direction: 'asc',
    },
    'price-high': {
        sort_by: 'price',
        sort_direction: 'desc',
    },
};

function CatalogPage() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [minPrice, setMinPrice] = useState('');
    const [debouncedMinPrice, setDebouncedMinPrice] = useState('');

    const [maxPrice, setMaxPrice] = useState('');
    const [debouncedMaxPrice, setDebouncedMaxPrice] = useState('');

    const [sortOption, setSortOption] = useState('featured');

    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    const {addItem, error: cartError} = useCart(); 
    const [cartMessage, setCartMessage] = useState('');

    async function handleAddToCart(product) {
        setCartMessage('');

        try {
            await addItem(product.id, 1);

            setCartMessage(`${product.title} added to cart.`);
            setTimeout(() => {
				setCartMessage('');
			}, 2000);
        } catch (error) {
            console.error('Failed to add product:', error);
        }
    }

    useEffect(() => {
        let isMounted = true;

        const params = new URLSearchParams();

        if (debouncedSearch) {
            params.set('search', debouncedSearch);
        }

        if (debouncedMinPrice) {
            params.set('min_price', debouncedMinPrice);
        }

        if (debouncedMaxPrice) {
            params.set('max_price', debouncedMaxPrice);
        }

        params.set('page', currentPage);

        const sorting = SORT_OPTIONS[sortOption];

        params.set('sort_by', sorting.sort_by);
        params.set('sort_direction', sorting.sort_direction);

        const url = `/api/v1/products?${params.toString()}`;

        async function fetchProducts() {
            setLoading(true);
            setError('');

            try {
                const response = await apiRequest(url);
                const paginator = response?.data?.products;
                const productList = paginator?.data;

                if (!Array.isArray(productList)) {
                    throw new Error('Invalid products response from server');
                }

                if (isMounted) {
                    setProducts(productList);
                
                    setPagination({
                        currentPage: paginator.current_page,
                        lastPage: paginator.last_page,
                        total: paginator.total,
                    });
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
    }, [
        debouncedSearch,
        debouncedMinPrice,
        debouncedMaxPrice,
        sortOption,
        currentPage
    ]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setDebouncedMinPrice(minPrice.trim());
            setDebouncedMaxPrice(maxPrice.trim());
            setCurrentPage(1);
        }, 400);

        return () => {
            clearTimeout(timeout);
        };
    }, [search, minPrice, maxPrice]);

    return (
        <CustomerLayout>
            <div className="page-heading">
                <div>
                    <h1>Shop all products</h1>
                    <p>Browse the products in our store.</p>
                </div>
            </div>

            <section className="catalog-controls" aria-label="Product filters">
                <SearchBar value={search} onChange={setSearch} />

                <div className="form-field">
                    <label htmlFor="min-price">Minimum price</label>
                    <input
                        id="min-price"
                        type="number"
                        min="0"
                        placeholder="$0"
                        value={minPrice}
                        onChange={(event) => setMinPrice(event.target.value)}
                    />
                </div>

                <div className="form-field">
                    <label htmlFor="max-price">Maximum price</label>
                    <input
                        id="max-price"
                        type="number"
                        min="0"
                        placeholder="No limit"
                        value={maxPrice}
                        onChange={(event) => setMaxPrice(event.target.value)}
                    />
                </div>

                <div className="form-field">
                    <label htmlFor="sort-products">Sort by</label>
                    <select
                        id="sort-products"
                        value={sortOption}
                        onChange={(event) => {
                            setSortOption(event.target.value);
                            setCurrentPage(1);
                        }}
                    >
                        <option value="featured">Featured</option>
                        <option value="price-low">Price: low to high</option>
                        <option value="price-high">Price: high to low</option>
                    </select>
                </div>
            </section>

            {loading && <p>Loading products...</p>}

            {error && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            {!loading && !error && products.length === 0 && (
                <p>No products available.</p>
            )}

            {cartMessage && (
                <p role="status">{cartMessage}</p>
            )}

            {cartError && (
                <p role="alert" className="error-message">
                    {cartError}
                </p>
            )}
            {!loading && !error && products.length > 0 && (
                <ProductGrid products={products} addToCart={handleAddToCart} />
            )}

            <Pagination currentPage={currentPage} lastPage={pagination.lastPage} onPageChange={setCurrentPage}/>
        </CustomerLayout>
    );
}

export default CatalogPage;