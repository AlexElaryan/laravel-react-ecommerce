import { apiRequest } from './api.js';

function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumber(value) {
    return value !== null
        && value !== ''
        && Number.isFinite(Number(value));
}

function isPeriod(value) {
    return isRecord(value)
        && typeof value.key === 'string'
        && typeof value.label === 'string'
        && typeof value.timezone === 'string';
}

function isMoney(value) {
    return typeof value === 'string' && isNumber(value);
}

function isOverview(data) {
    const summary = data?.summary;

    return isRecord(summary)
        && isPeriod(data.period)
        && isNumber(summary.total_products)
        && isNumber(summary.total_orders)
        && isMoney(summary.total_revenue)
        && isNumber(summary.products_sold);
}

function isSales(data) {
    const summary = data?.summary;

    return isRecord(summary)
        && isPeriod(data.period)
        && ['day', 'month'].includes(data.granularity)
        && isMoney(summary.total_revenue)
        && isNumber(summary.paid_orders)
        && isMoney(summary.average_order_value)
        && isNumber(summary.products_sold)
        && Array.isArray(data.revenue_over_time)
        && data.revenue_over_time.every((row) => isRecord(row)
            && typeof row.date === 'string'
            && isMoney(row.revenue)
            && isNumber(row.paid_orders)
            && isNumber(row.products_sold));
}

function isOrders(data) {
    const summary = data?.summary;

    return isRecord(summary)
        && isPeriod(data.period)
        && ['day', 'month'].includes(data.granularity)
        && isNumber(summary.total_orders)
        && Array.isArray(data.status_breakdown)
        && data.status_breakdown.every((row) => isRecord(row)
            && typeof row.status === 'string'
            && isNumber(row.orders))
        && Array.isArray(data.orders_over_time)
        && data.orders_over_time.every((row) => isRecord(row)
            && typeof row.date === 'string'
            && isNumber(row.total_orders));
}

function isProducts(data) {
    const summary = data?.summary;

    return isRecord(summary)
        && isPeriod(data.period)
        && isNumber(data.low_stock_threshold)
        && isNumber(summary.total_products)
        && isNumber(summary.active_products)
        && isNumber(summary.inactive_products)
        && isNumber(summary.out_of_stock_products)
        && isNumber(summary.low_stock_products)
        && isNumber(summary.products_created);
}

function isTopProducts(data) {
    return isPeriod(data?.period)
        && ['quantity', 'revenue'].includes(data.sort_by)
        && Array.isArray(data.products)
        && data.products.length <= 10
        && data.products.every((product) => isRecord(product)
            && (product.id === null || isNumber(product.id))
            && typeof product.title === 'string'
            && (product.image_url === null || typeof product.image_url === 'string')
            && isNumber(product.quantity_sold)
            && isMoney(product.revenue));
}

function buildQuery(params = {}) {
    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value));
        }
    }

    return query.toString();
}

async function getStatistics(endpoint, params, signal, validate) {
    const query = buildQuery(params);
    const response = await apiRequest(
        `/api/v1/admin/statistics/${endpoint}${query ? `?${query}` : ''}`,
        { signal }
    );

    if (response?.success !== true || !validate(response.data)) {
        throw new Error(`Invalid ${endpoint} statistics response from server.`);
    }

    return response.data;
}

export function getStatisticsOverview(params, { signal } = {}) {
    return getStatistics('overview', params, signal, isOverview);
}

export function getStatisticsSales(params, { signal } = {}) {
    return getStatistics('sales', params, signal, isSales);
}

export function getStatisticsOrders(params, { signal } = {}) {
    return getStatistics('orders', params, signal, isOrders);
}

export function getStatisticsProducts(params, { signal } = {}) {
    return getStatistics('products', params, signal, isProducts);
}

export function getTopSellingProducts(params, { signal } = {}) {
    return getStatistics('top-products', params, signal, isTopProducts);
}
