import { useEffect, useState } from 'react';

import {
    formatStatisticsCurrency,
    formatStatisticsNumber,
} from '../../../utils/formatStatistics.js';

function ProductThumbnail({ imageUrl, title }) {
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setImageFailed(false);
    }, [imageUrl]);

    if (!imageUrl || imageFailed) {
        return (
            <span className="statistics-product-placeholder" aria-label="Product image unavailable">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
                    <path d="m4.5 7.5 7.5 4 7.5-4M12 12v9" />
                </svg>
            </span>
        );
    }

    return (
        <img
            className="statistics-product-image"
            src={imageUrl}
            alt={title}
            loading="lazy"
            onError={() => setImageFailed(true)}
        />
    );
}

function TopProductsTable({
    products,
    sortBy,
    onSortChange,
}) {
    return (
        <div className="statistics-section-content">
            <div className="statistics-table-toolbar">
                <p>Historical purchase prices are used for revenue.</p>
                <div className="form-field statistics-sort-field">
                    <label htmlFor="top-products-sort">Sort by</label>
                    <select
                        id="top-products-sort"
                        value={sortBy}
                        onChange={(event) => onSortChange(event.target.value)}
                    >
                        <option value="quantity">Quantity sold</option>
                        <option value="revenue">Revenue generated</option>
                    </select>
                </div>
            </div>

            {products.length === 0 ? (
                <div className="statistics-table-empty">
                    <span className="statistics-empty-mark" aria-hidden="true">—</span>
                    <h3>No products sold</h3>
                    <p>There are no eligible paid-order items in the selected period.</p>
                </div>
            ) : (
                <div className="table-wrap statistics-table-wrap">
                    <table className="statistics-products-table">
                        <thead>
                            <tr>
                                <th scope="col">Product</th>
                                <th scope="col">Quantity sold</th>
                                <th scope="col">Revenue generated</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((product, index) => (
                                <tr
                                    key={product.id ?? `deleted-${index}-${product.title}`}
                                >
                                    <td>
                                        <div className="statistics-product-cell">
                                            <ProductThumbnail
                                                imageUrl={product.image_url}
                                                title={product.title}
                                            />
                                            <div>
                                                <strong>{product.title}</strong>
                                                {product.id === null && (
                                                    <span className="statistics-deleted-label">
                                                        No longer in catalogue
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td>{formatStatisticsNumber(product.quantity_sold)}</td>
                                    <td className="statistics-revenue-cell">
                                        {formatStatisticsCurrency(product.revenue)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default TopProductsTable;
