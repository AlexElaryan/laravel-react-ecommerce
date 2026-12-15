import { useEffect, useState } from 'react';

import StatusBadge from '../../components/StatusBadge.jsx';
import AdminLayout from '../../layouts/AdminLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

const STATUS_ACTIONS = {
    pending: [
        { status: 'processing', label: 'Mark as processing' },
        { status: 'cancelled', label: 'Cancel order' },
    ],
    processing: [
        { status: 'paid', label: 'Mark as paid' },
        { status: 'cancelled', label: 'Cancel order' },
    ],
    paid: [],
    cancelled: [],
};

function AdminOrderDetailsPage() {
    const orderId = window.location.hash.match(/^#\/admin\/orders\/([^/?#]+)/)?.[1] ?? '';
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState('');
    const [statusError, setStatusError] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [updatingStatus, setUpdatingStatus] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function fetchOrder() {
            setLoading(true);
            setNotFound(false);
            setError('');
            setOrder(null);

            if (!/^\d+$/.test(orderId)) {
                setNotFound(true);
                setLoading(false);
                return;
            }

            try {
                const response = await apiRequest(
                    `/api/v1/admin/orders/${encodeURIComponent(orderId)}`
                );
                const orderData = response?.data?.order;

                if (!orderData || typeof orderData !== 'object') {
                    throw new Error('Invalid order response from server.');
                }

                if (isMounted) {
                    setOrder(orderData);
                }
            } catch (requestError) {
                if (isMounted) {
                    if (requestError.status === 404) {
                        setNotFound(true);
                    } else {
                        setError(
                            getApiErrorMessage(
                                requestError,
                                'Failed to load this order.'
                            )
                        );
                    }
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchOrder();

        return () => {
            isMounted = false;
        };
    }, [orderId]);

    async function handleStatusUpdate(nextStatus) {
        if (updatingStatus) {
            return;
        }

        if (
            nextStatus === 'cancelled' &&
            !window.confirm(
                `Cancel order #${orderId}? The backend will restore eligible product stock.`
            )
        ) {
            return;
        }

        setUpdatingStatus(nextStatus);
        setStatusError('');
        setStatusMessage('');

        try {
            const response = await apiRequest(
                `/api/v1/admin/orders/${encodeURIComponent(orderId)}/status`,
                {
                    method: 'PATCH',
                    body: { status: nextStatus },
                }
            );
            const updatedOrder = response?.data?.order;

            if (!updatedOrder || typeof updatedOrder !== 'object') {
                throw new Error('Invalid order response after status update.');
            }

            setOrder(updatedOrder);
            setStatusMessage(response.message || 'Order status updated successfully.');
        } catch (requestError) {
            setStatusError(
                getApiErrorMessage(
                    requestError,
                    'Failed to update order status.'
                )
            );
        } finally {
            setUpdatingStatus('');
        }
    }

    const statusActions = order
        ? STATUS_ACTIONS[order.status] ?? []
        : [];
    const customerName = [
        order?.customer?.name,
        order?.customer?.surname,
    ].filter(Boolean).join(' ');

    return (
        <AdminLayout>
            <p><a href="#/admin/orders">← Back to orders</a></p>

            {loading && <p>Loading order...</p>}

            {!loading && notFound && (
                <div className="panel">
                    <p>Order not found. Check the order ID and try again.</p>
                </div>
            )}

            {!loading && error && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            {!loading && order && (
                <>
                    <div className="page-heading">
                        <div>
                            <h1>Order {order.id}</h1>
                            <p>
                                {customerName || 'Customer unavailable'}
                                {order.customer?.email && ` · ${order.customer.email}`}
                                {' · Placed '}
                                {new Date(order.created_at).toLocaleString()}
                            </p>
                        </div>
                        <StatusBadge status={order.status} />
                    </div>

                    {statusError && (
                        <p role="alert" className="error-message">
                            {statusError}
                        </p>
                    )}

                    {statusMessage && (
                        <p role="status">{statusMessage}</p>
                    )}

                    <section className="panel">
                        <h2>Order status</h2>
                        {statusActions.length > 0 ? (
                            <div className="admin-order-actions">
                                {statusActions.map((action) => (
                                    <button
                                        key={action.status}
                                        type="button"
                                        className={
                                            action.status === 'cancelled'
                                                ? 'button-secondary'
                                                : ''
                                        }
                                        disabled={Boolean(updatingStatus)}
                                        onClick={() => handleStatusUpdate(action.status)}
                                    >
                                        {updatingStatus === action.status
                                            ? 'Updating...'
                                            : action.label}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <p className="muted-text">
                                This order's status cannot be changed.
                            </p>
                        )}
                    </section>

                    <section className="panel order-customer-panel">
                        <h2>Customer</h2>
                        <p>{customerName || 'Customer unavailable'}</p>
                        {order.customer?.email && <p>{order.customer.email}</p>}
                    </section>

                    <section className="panel">
                        <h2>Order items</h2>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Price</th>
                                        <th>Quantity</th>
                                        <th>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(Array.isArray(order.items) ? order.items : []).map((item) => (
                                        <tr key={item.id}>
                                            <td>{item.product_title}</td>
                                            <td>{formatCurrency(item.product_price)}</td>
                                            <td>{item.quantity}</td>
                                            <td>{formatCurrency(item.subtotal)}</td>
                                        </tr>
                                    ))}
                                    {order.items?.length === 0 && (
                                        <tr><td colSpan="4">No items recorded.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="cart-total">
                            <span>Order total</span>
                            <strong>{formatCurrency(order.total_amount)}</strong>
                        </div>
                    </section>
                </>
            )}
        </AdminLayout>
    );
}

export default AdminOrderDetailsPage;
