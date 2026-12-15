import { useEffect, useState } from 'react';

import StatusBadge from '../../components/StatusBadge.jsx';
import AdminLayout from '../../layouts/AdminLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

const PAGE_SIZE = 100;
const ORDER_STATUSES = ['pending', 'processing', 'paid', 'cancelled'];

async function forEachPage(endpoint, collectionName, onPage) {
    let page = 1;
    let lastPage = 1;

    while (page <= lastPage) {
        const query = new URLSearchParams({
            page: String(page),
            per_page: String(PAGE_SIZE),
        });
        const response = await apiRequest(`${endpoint}?${query.toString()}`);
        const paginator = response?.data?.[collectionName];

        if (!Array.isArray(paginator?.data)) {
            throw new Error(`Invalid ${collectionName} response from server.`);
        }

        const responseLastPage = Number(paginator.last_page);

        if (!Number.isInteger(responseLastPage) || responseLastPage < 1) {
            throw new Error(`Invalid ${collectionName} pagination response.`);
        }

        lastPage = responseLastPage;
        onPage(paginator.data, page);
        page += 1;
    }
}

function createEmptyStats() {
    return {
        totalOrders: 0,
        orderCounts: {
            pending: 0,
            processing: 0,
            paid: 0,
            cancelled: 0,
        },
        paidRevenueMinor: 0,
        totalProducts: 0,
        activeProducts: 0,
    };
}

function AdminDashboardPage() {
    const [stats, setStats] = useState(createEmptyStats);
    const [recentOrders, setRecentOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let isMounted = true;

        async function fetchDashboardData() {
            setLoading(true);
            setError('');

            const nextStats = createEmptyStats();
            let nextRecentOrders = [];

            try {
                await Promise.all([
                    forEachPage(
                        '/api/v1/admin/orders',
                        'orders',
                        (orders, page) => {
                            nextStats.totalOrders += orders.length;

                            for (const order of orders) {
                                if (ORDER_STATUSES.includes(order.status)) {
                                    nextStats.orderCounts[order.status] += 1;
                                }

                                if (order.status === 'paid') {
                                    const amount = Number(order.total_amount);

                                    if (Number.isFinite(amount)) {
                                        nextStats.paidRevenueMinor += Math.round(amount * 100);
                                    }
                                }
                            }

                            if (page === 1) {
                                nextRecentOrders = orders.slice(0, 5);
                            }
                        }
                    ),
                    forEachPage(
                        '/api/v1/admin/products',
                        'products',
                        (products) => {
                            nextStats.totalProducts += products.length;
                            nextStats.activeProducts += products.filter(
                                (product) => product.is_active
                            ).length;
                        }
                    ),
                ]);

                if (isMounted) {
                    setStats(nextStats);
                    setRecentOrders(nextRecentOrders);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        getApiErrorMessage(
                            requestError,
                            'Failed to load dashboard data.'
                        )
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchDashboardData();

        return () => {
            isMounted = false;
        };
    }, [reloadKey]);

    const inactiveProducts = stats.totalProducts - stats.activeProducts;

    return (
        <AdminLayout>
            <div className="page-heading">
                <div>
                    <h1>Dashboard</h1>
                    <p>Store overview</p>
                </div>
            </div>

            {loading && <p>Loading dashboard...</p>}

            {error && (
                <>
                    <p role="alert" className="error-message">{error}</p>
                    <button
                        type="button"
                        onClick={() => setReloadKey((previous) => previous + 1)}
                    >
                        Retry
                    </button>
                </>
            )}

            {!loading && !error && (
                <>
                    <section className="summary-cards dashboard-summary-cards">
                        <article className="panel">
                            <p>Total orders</p>
                            <strong>{stats.totalOrders}</strong>
                        </article>
                        <article className="panel">
                            <p>Pending orders</p>
                            <strong>{stats.orderCounts.pending}</strong>
                        </article>
                        <article className="panel">
                            <p>Processing orders</p>
                            <strong>{stats.orderCounts.processing}</strong>
                        </article>
                        <article className="panel">
                            <p>Paid orders</p>
                            <strong>{stats.orderCounts.paid}</strong>
                        </article>
                        <article className="panel">
                            <p>Cancelled orders</p>
                            <strong>{stats.orderCounts.cancelled}</strong>
                        </article>
                        <article className="panel">
                            <p>Revenue from paid orders</p>
                            <strong>{formatCurrency(stats.paidRevenueMinor / 100)}</strong>
                        </article>
                        <article className="panel">
                            <p>Total products</p>
                            <strong>{stats.totalProducts}</strong>
                        </article>
                        <article className="panel">
                            <p>Active / inactive products</p>
                            <strong>{stats.activeProducts} / {inactiveProducts}</strong>
                        </article>
                    </section>

                    {stats.totalProducts === 0 && (
                        <p className="muted-text">No products in the catalog yet.</p>
                    )}

                    <div className="page-heading dashboard-recent-heading">
                        <div>
                            <h2>Recent orders</h2>
                            <p>Latest customer orders</p>
                        </div>
                        <a className="button-link" href="#/admin/orders">
                            View all orders
                        </a>
                    </div>

                    {recentOrders.length === 0 ? (
                        <div className="panel">
                            <p>No orders yet.</p>
                        </div>
                    ) : (
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Order ID</th>
                                        <th>Customer</th>
                                        <th>Date</th>
                                        <th>Total</th>
                                        <th>Status</th>
                                        <th>Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentOrders.map((order) => {
                                        const customerName = [
                                            order.customer?.name,
                                            order.customer?.surname,
                                        ].filter(Boolean).join(' ');

                                        return (
                                            <tr key={order.id}>
                                                <td>{order.id}</td>
                                                <td>{customerName || 'Customer unavailable'}</td>
                                                <td>
                                                    {new Date(order.created_at).toLocaleDateString()}
                                                </td>
                                                <td>{formatCurrency(order.total_amount)}</td>
                                                <td><StatusBadge status={order.status} /></td>
                                                <td>
                                                    <a href={`#/admin/orders/${order.id}`}>
                                                        View Details
                                                    </a>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </AdminLayout>
    );
}

export default AdminDashboardPage;
