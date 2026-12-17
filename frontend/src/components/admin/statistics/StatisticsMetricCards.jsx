import { formatStatisticsNumber } from '../../../utils/formatStatistics.js';

const ICON_PATHS = {
    products: (
        <>
            <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
            <path d="m4.5 7.5 7.5 4 7.5-4M12 12v9" />
        </>
    ),
    orders: (
        <>
            <path d="M5 4h14v16H5z" />
            <path d="M8 8h8M8 12h8M8 16h5" />
        </>
    ),
    revenue: (
        <>
            <path d="M12 3v18M17 7.5c0-1.4-1.9-2.5-4.5-2.5S8 6.1 8 7.5s1.9 2.5 4.5 2.5 4.5 1.1 4.5 2.5-1.9 2.5-4.5 2.5S8 13.9 8 12.5" />
        </>
    ),
    sold: (
        <>
            <path d="M4 19V5M4 19h16" />
            <path d="m7 15 4-4 3 2 5-6" />
        </>
    ),
    active: (
        <>
            <path d="m5 12 4 4L19 6" />
            <circle cx="12" cy="12" r="9" />
        </>
    ),
    inactive: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="m9 9 6 6m0-6-6 6" />
        </>
    ),
    stock: (
        <>
            <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
            <path d="M12 12v5" />
            <path d="M12 8h.01" />
        </>
    ),
    created: (
        <>
            <path d="M5 4h14v16H5z" />
            <path d="M8 2v4m8-4v4M8 11h8m-8 4h5" />
        </>
    ),
};

function MetricIcon({ name }) {
    return (
        <span className="statistics-metric-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                {ICON_PATHS[name] ?? ICON_PATHS.products}
            </svg>
        </span>
    );
}

function StatisticsMetricCards({ items, className = '' }) {
    return (
        <div className={`statistics-metric-grid ${className}`.trim()}>
            {items.map((item) => (
                <article className="statistics-metric-card" key={item.label}>
                    <div className="statistics-metric-copy">
                        <p>{item.label}</p>
                        <strong>{item.formattedValue ?? formatStatisticsNumber(item.value)}</strong>
                        {item.helper && <span>{item.helper}</span>}
                    </div>
                    <MetricIcon name={item.icon} />
                </article>
            ))}
        </div>
    );
}

export default StatisticsMetricCards;
