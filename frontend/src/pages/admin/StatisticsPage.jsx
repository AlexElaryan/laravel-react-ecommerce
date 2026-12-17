import { lazy, Suspense, useEffect, useMemo, useState } from 'react';

import ProductsStatistics from '../../components/admin/statistics/ProductsStatistics.jsx';
import StatisticsMetricCards from '../../components/admin/statistics/StatisticsMetricCards.jsx';
import StatisticsPeriodFilter from '../../components/admin/statistics/StatisticsPeriodFilter.jsx';
import TopProductsTable from '../../components/admin/statistics/TopProductsTable.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../layouts/AdminLayout.jsx';
import {
    getStatisticsOrders,
    getStatisticsOverview,
    getStatisticsProducts,
    getStatisticsSales,
    getTopSellingProducts,
} from '../../services/statistics.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import {
    formatStatisticsCurrency,
    formatStatisticsDate,
} from '../../utils/formatStatistics.js';

const SalesStatistics = lazy(() => import(
    '../../components/admin/statistics/StatisticsCharts.jsx'
).then((module) => ({ default: module.SalesStatistics })));
const OrdersStatistics = lazy(() => import(
    '../../components/admin/statistics/StatisticsCharts.jsx'
).then((module) => ({ default: module.OrdersStatistics })));

const PERIOD_LABELS = {
    today: 'Today',
    yesterday: 'Yesterday',
    last_7_days: 'Last 7 days',
    last_30_days: 'Last 30 days',
    this_month: 'This month',
    last_month: 'Last month',
    all_time: 'All time',
};

const INITIAL_SECTION_STATE = {
    overview: { status: 'loading', data: null, error: '' },
    sales: { status: 'loading', data: null, error: '' },
    orders: { status: 'loading', data: null, error: '' },
    products: { status: 'loading', data: null, error: '' },
    topProducts: { status: 'loading', data: null, error: '' },
};

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

function getUtcDateString(date) {
    return date.toISOString().slice(0, 10);
}

function getDefaultDateRange() {
    const end = new Date();
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 29);

    return {
        from: getUtcDateString(start),
        to: getUtcDateString(end),
    };
}

function getInitialFilters() {
    const today = new Date();

    return {
        period: 'last_30_days',
        year: String(today.getUTCFullYear()),
        month: String(today.getUTCMonth() + 1),
        ...getDefaultDateRange(),
    };
}

function getPeriodParams(filters) {
    const params = { period: filters.period };

    if (filters.period === 'month') {
        const year = Number(filters.year);
        const month = Number(filters.month);

        if (
            !Number.isInteger(year)
            || year < 2000
            || year > 2100
            || !Number.isInteger(month)
            || month < 1
            || month > 12
        ) {
            return null;
        }

        params.year = year;
        params.month = month;
    }

    if (filters.period === 'custom') {
        if (
            !filters.from
            || !filters.to
            || filters.from > filters.to
            || Number.isNaN(Date.parse(`${filters.from}T00:00:00Z`))
            || Number.isNaN(Date.parse(`${filters.to}T00:00:00Z`))
        ) {
            return null;
        }

        params.from = filters.from;
        params.to = filters.to;
    }

    return params;
}

function getFilterError(filters) {
    if (filters.period === 'month') {
        const year = Number(filters.year);
        const month = Number(filters.month);

        if (!Number.isInteger(year) || year < 2000 || year > 2100) {
            return 'Choose a year between 2000 and 2100.';
        }

        if (!Number.isInteger(month) || month < 1 || month > 12) {
            return 'Choose a valid month.';
        }
    }

    if (filters.period === 'custom') {
        if (!filters.from || !filters.to) {
            return 'Choose both a start date and an end date.';
        }

        if (filters.from > filters.to) {
            return 'The start date must be on or before the end date.';
        }
    }

    return '';
}

function getSelectedPeriodLabel(filters, periodFromApi) {
    if (periodFromApi) {
        return periodFromApi;
    }

    if (filters.period === 'month') {
        const month = Number(filters.month);
        const monthName = MONTH_NAMES[month - 1];

        return monthName
            ? `${monthName} ${filters.year}`
            : 'Specific month';
    }

    if (filters.period === 'custom') {
        if (filters.from && filters.to) {
            return `${formatStatisticsDate(filters.from)} – ${formatStatisticsDate(filters.to)}`;
        }

        return 'Custom date range';
    }

    return PERIOD_LABELS[filters.period] ?? filters.period;
}

function StatisticsSection({
    id,
    title,
    description,
    section,
    loadingType,
    onRetry,
    children,
}) {
    return (
        <section className="statistics-section" aria-labelledby={`${id}-heading`}>
            <div className="statistics-section-heading">
                <div>
                    <h2 id={`${id}-heading`}>{title}</h2>
                    <p>{description}</p>
                </div>
            </div>

            {section.status === 'loading' && (
                <div
                    className={`statistics-skeleton statistics-skeleton-${loadingType}`}
                    aria-label={`Loading ${title.toLowerCase()}`}
                    aria-busy="true"
                >
                    {loadingType === 'cards' && Array.from({ length: 4 }, (_, index) => (
                        <span className="statistics-skeleton-card" key={index} />
                    ))}
                    {loadingType === 'table' && Array.from({ length: 4 }, (_, index) => (
                        <span className="statistics-skeleton-row" key={index} />
                    ))}
                </div>
            )}

            {section.status === 'error' && (
                <div className="statistics-request-error" role="alert">
                    <div>
                        <strong>Could not load {title.toLowerCase()}.</strong>
                        <p>{section.error}</p>
                    </div>
                    <button className="button-secondary" type="button" onClick={onRetry}>
                        Retry
                    </button>
                </div>
            )}

            {section.status === 'idle' && (
                <div className="statistics-inline-empty">
                    Select a valid reporting period to load this section.
                </div>
            )}

            {section.status === 'success' && children}
        </section>
    );
}

function StatisticsPage() {
    const { refreshUser } = useAuth();
    const [filters, setFilters] = useState(getInitialFilters);
    const [sections, setSections] = useState(INITIAL_SECTION_STATE);
    const [sortBy, setSortBy] = useState('quantity');
    const [refreshKey, setRefreshKey] = useState(0);
    const [lastUpdated, setLastUpdated] = useState(null);
    const periodParams = useMemo(
        () => getPeriodParams(filters),
        [filters]
    );
    const validationMessage = getFilterError(filters);
    const isRefreshing = Object.values(sections).some(
        (section) => section.status === 'loading'
    );

    useEffect(() => {
        const sectionNames = ['overview', 'sales', 'orders', 'products'];

        if (!periodParams) {
            setSections((current) => ({
                ...current,
                ...Object.fromEntries(sectionNames.map((name) => [
                    name,
                    { status: 'idle', data: null, error: '' },
                ])),
            }));
            setLastUpdated(null);
            return undefined;
        }

        let isActive = true;
        let authRefreshPromise = null;
        const controller = new AbortController();
        const requests = [
            ['overview', getStatisticsOverview],
            ['sales', getStatisticsSales],
            ['orders', getStatisticsOrders],
            ['products', getStatisticsProducts],
        ];

        setSections((current) => ({
            ...current,
            ...Object.fromEntries(sectionNames.map((name) => [
                name,
                { status: 'loading', data: null, error: '' },
            ])),
        }));

        async function loadSection([name, request]) {
            try {
                const data = await request(periodParams, {
                    signal: controller.signal,
                });

                if (isActive) {
                    setSections((current) => ({
                        ...current,
                        [name]: { status: 'success', data, error: '' },
                    }));
                }

                return true;
            } catch (requestError) {
                if (!isActive || requestError.name === 'AbortError') {
                    return false;
                }

                setSections((current) => ({
                    ...current,
                    [name]: {
                        status: 'error',
                        data: null,
                        error: getApiErrorMessage(
                            requestError,
                            'The statistics request failed.'
                        ),
                    },
                }));

                if (requestError.status === 401 && !authRefreshPromise) {
                    authRefreshPromise = refreshUser().catch(() => null);
                }

                return false;
            }
        }

        Promise.all(requests.map(loadSection)).then((results) => {
            if (isActive && results.some(Boolean)) {
                setLastUpdated(new Date());
            }
        });

        return () => {
            isActive = false;
            controller.abort();
        };
    }, [periodParams, refreshKey, refreshUser]);

    useEffect(() => {
        if (!periodParams) {
            setSections((current) => ({
                ...current,
                topProducts: { status: 'idle', data: null, error: '' },
            }));
            setLastUpdated(null);
            return undefined;
        }

        let isActive = true;
        let authRefreshPromise = null;
        const controller = new AbortController();
        const params = { ...periodParams, sort_by: sortBy };

        setSections((current) => ({
            ...current,
            topProducts: { status: 'loading', data: null, error: '' },
        }));

        async function loadTopProducts() {
            try {
                const data = await getTopSellingProducts(params, {
                    signal: controller.signal,
                });

                if (isActive) {
                    setSections((current) => ({
                        ...current,
                        topProducts: { status: 'success', data, error: '' },
                    }));
                    setLastUpdated(new Date());
                }
            } catch (requestError) {
                if (!isActive || requestError.name === 'AbortError') {
                    return;
                }

                setSections((current) => ({
                    ...current,
                    topProducts: {
                        status: 'error',
                        data: null,
                        error: getApiErrorMessage(
                            requestError,
                            'The top-products request failed.'
                        ),
                    },
                }));

                if (requestError.status === 401 && !authRefreshPromise) {
                    authRefreshPromise = refreshUser().catch(() => null);
                }
            }
        }

        loadTopProducts();

        return () => {
            isActive = false;
            controller.abort();
        };
    }, [periodParams, refreshKey, refreshUser, sortBy]);

    function updateFilter(name, value) {
        setFilters((current) => {
            const next = { ...current, [name]: value };

            if (name === 'period' && value === 'custom') {
                Object.assign(next, getDefaultDateRange());
            }

            return next;
        });
    }

    function retryStatistics() {
        setRefreshKey((current) => current + 1);
    }

    const periodLabel = getSelectedPeriodLabel(
        filters,
        sections.overview.data?.period?.label
    );
    const updatedLabel = lastUpdated
        ? new Intl.DateTimeFormat('en-US', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'UTC',
        }).format(lastUpdated)+' UTC'
        : 'Not updated yet';

    const overviewCards = sections.overview.data
        ? [
            {
                label: 'Total products',
                value: sections.overview.data.summary.total_products,
                icon: 'products',
            },
            {
                label: 'Total orders',
                value: sections.overview.data.summary.total_orders,
                icon: 'orders',
            },
            {
                label: 'Total revenue',
                formattedValue: formatStatisticsCurrency(
                    sections.overview.data.summary.total_revenue
                ),
                icon: 'revenue',
            },
            {
                label: 'Products sold',
                value: sections.overview.data.summary.products_sold,
                icon: 'sold',
            },
        ]
        : [];

    return (
        <AdminLayout>
            <div className="statistics-page">
                <header className="statistics-page-header">
                    <div className="statistics-page-title">
                        <span className="statistics-eyebrow">Admin reporting</span>
                        <h1>Statistics</h1>
                        <p>Track sales, orders, and inventory performance.</p>
                        <span className="statistics-period-label">
                            Reporting period: <strong>{periodLabel}</strong>
                        </span>
                    </div>

                    <div className="statistics-header-actions">
                        <div className="statistics-updated">
                            <span>Last updated</span>
                            <strong>{updatedLabel}</strong>
                        </div>
                        <button
                            className="statistics-refresh-button"
                            type="button"
                            onClick={retryStatistics}
                            disabled={isRefreshing || !periodParams}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M20 7v5h-5M4 17v-5h5" />
                                <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
                            </svg>
                            {isRefreshing ? 'Refreshing…' : 'Refresh'}
                        </button>
                    </div>
                </header>

                <StatisticsPeriodFilter
                    filters={filters}
                    validationMessage={validationMessage}
                    onChange={updateFilter}
                />

                <StatisticsSection
                    id="overview"
                    title="Performance overview"
                    description="Store totals and paid sales for the selected reporting period."
                    section={sections.overview}
                    loadingType="cards"
                    onRetry={retryStatistics}
                >
                    <StatisticsMetricCards items={overviewCards} className="statistics-overview-grid" />
                </StatisticsSection>

                <StatisticsSection
                    id="sales"
                    title="Sales"
                    description="Revenue is calculated from historical purchase-time prices."
                    section={sections.sales}
                    loadingType="chart"
                    onRetry={retryStatistics}
                >
                    <Suspense fallback={<div className="statistics-skeleton-chart" aria-label="Loading sales chart" />}>
                        <SalesStatistics data={sections.sales.data} />
                    </Suspense>
                </StatisticsSection>

                <StatisticsSection
                    id="orders"
                    title="Orders"
                    description="Order trends are grouped by order creation date."
                    section={sections.orders}
                    loadingType="chart"
                    onRetry={retryStatistics}
                >
                    <Suspense fallback={<div className="statistics-skeleton-chart" aria-label="Loading orders charts" />}>
                        <OrdersStatistics data={sections.orders.data} />
                    </Suspense>
                </StatisticsSection>

                <StatisticsSection
                    id="products"
                    title="Products and inventory"
                    description="Current inventory is shown separately from period-based product creation."
                    section={sections.products}
                    loadingType="cards"
                    onRetry={retryStatistics}
                >
                    <ProductsStatistics data={sections.products.data} />
                </StatisticsSection>

                <StatisticsSection
                    id="top-products"
                    title="Top-selling products"
                    description="Top 10 items from eligible paid orders in the selected period."
                    section={sections.topProducts}
                    loadingType="table"
                    onRetry={retryStatistics}
                >
                    <TopProductsTable
                        products={sections.topProducts.data?.products ?? []}
                        sortBy={sortBy}
                        onSortChange={setSortBy}
                    />
                </StatisticsSection>
            </div>
        </AdminLayout>
    );
}

export default StatisticsPage;
