import { useEffect, useState } from 'react';

import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import AdminLayout from '../../layouts/AdminLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

const ORDERS_PER_PAGE = 12;

function AdminOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1 });
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [appliedFilters, setAppliedFilters] = useState({ search: '', status: '' });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function fetchOrders() {
            setLoading(true);
            setError('');

            const query = new URLSearchParams({
                page: String(page),
                per_page: String(ORDERS_PER_PAGE),
            });

            if (appliedFilters.search) {
                query.set('search', appliedFilters.search);
            }

            if (appliedFilters.status) {
                query.set('status', appliedFilters.status);
            }

            try {
                const response = await apiRequest(
                    `/api/v1/admin/orders?${query.toString()}`
                );
                const paginator = response?.data?.orders;

                if (!Array.isArray(paginator?.data)) {
                    throw new Error('Invalid orders response from server.');
                }

                if (isMounted) {
                    setOrders(paginator.data);
                    setPagination({
                        currentPage: Number(paginator.current_page) || 1,
                        lastPage: Number(paginator.last_page) || 1,
                    });
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        getApiErrorMessage(
                            requestError,
                            'Failed to load orders.'
                        )
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchOrders();

        return () => {
            isMounted = false;
        };
    }, [page, appliedFilters]);

    function handleFilterSubmit(event) {
        event.preventDefault();
        setPage(1);
        setAppliedFilters({
            search: search.trim(),
            status,
        });
    }

    return (
        <AdminLayout>
            <div className="page-heading">
                <div>
                    <h1>Orders</h1>
                    <p>Review and manage customer orders.</p>
                </div>
            </div>

            <form className="admin-order-filters" onSubmit={handleFilterSubmit}>
                <div className="form-field">
                    <label htmlFor="order-search">Search orders</label>
                    <input
                        id="order-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Order ID, customer, or email"
                    />
                </div>

                <div className="form-field">
                    <label htmlFor="order-status-filter">Status</label>
                    <select
                        id="order-status-filter"
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        <option value="">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="paid">Paid</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                <button type="submit" disabled={loading}>
                    Apply filters
                </button>
            </form>

            {loading && <p>Loading orders...</p>}

            {error && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            {!loading && !error && orders.length === 0 && (
                <div className="panel">
                    <p>No orders found.</p>
                </div>
            )}

            {!loading && !error && orders.length > 0 && (
                <>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Order date</th>
                                    <th>Items</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                    <th>Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => {
                                    const customerName = [
                                        order.customer?.name,
                                        order.customer?.surname,
                                    ].filter(Boolean).join(' ');

                                    return (
                                        <tr key={order.id}>
                                            <td>{order.id}</td>
                                            <td>
                                                {customerName || 'Customer unavailable'}
                                                {order.customer?.email && (
                                                    <>
                                                        <br />
                                                        <span className="muted-text">
                                                            {order.customer.email}
                                                        </span>
                                                    </>
                                                )}
                                            </td>
                                            <td>
                                                {new Date(order.created_at).toLocaleDateString()}
                                            </td>
                                            <td>{order.items_count ?? '—'}</td>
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

                    {pagination.lastPage > 1 && (
                        <Pagination
                            currentPage={pagination.currentPage}
                            lastPage={pagination.lastPage}
                            onPageChange={setPage}
                            ariaLabel="Admin order pages"
                        />
                    )}
                </>
            )}
        </AdminLayout>
    );
}

export default AdminOrdersPage;
