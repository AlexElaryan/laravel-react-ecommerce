import StatisticsMetricCards from './StatisticsMetricCards.jsx';
import {
    formatStatisticsNumber,
} from '../../../utils/formatStatistics.js';

function ProductsStatistics({ data }) {
    const summary = data.summary;
    const inventoryCards = [
        {
            label: 'Total products',
            value: summary.total_products,
            icon: 'products',
        },
        {
            label: 'Active products',
            value: summary.active_products,
            icon: 'active',
        },
        {
            label: 'Inactive products',
            value: summary.inactive_products,
            icon: 'inactive',
        },
        {
            label: 'Out of stock',
            value: summary.out_of_stock_products,
            icon: 'stock',
        },
        {
            label: 'Low stock',
            value: summary.low_stock_products,
            icon: 'stock',
            helper: `Above 0, up to ${formatStatisticsNumber(data.low_stock_threshold)} units`,
        },
    ];

    return (
        <div className="statistics-section-content">
            <div className="statistics-inventory-heading">
                <div>
                    <h3>Current catalogue and inventory</h3>
                    <p>These figures reflect current stock, independent of the selected period.</p>
                </div>
                <span className="statistics-threshold">
                    Low-stock threshold: {formatStatisticsNumber(data.low_stock_threshold)} units
                </span>
            </div>

            <StatisticsMetricCards items={inventoryCards} className="statistics-inventory-grid" />

            {Number(summary.total_products) === 0 && (
                <p className="statistics-inline-empty">
                    No products are currently in the catalogue.
                </p>
            )}

            <article className="statistics-created-card">
                <div className="statistics-created-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 4h14v16H5z" />
                        <path d="M8 2v4m8-4v4M8 11h8m-8 4h5" />
                    </svg>
                </div>
                <div>
                    <span>Period-dependent</span>
                    <p>Products created during {data.period.label}</p>
                    <strong>{formatStatisticsNumber(summary.products_created)}</strong>
                </div>
            </article>
        </div>
    );
}

export default ProductsStatistics;
