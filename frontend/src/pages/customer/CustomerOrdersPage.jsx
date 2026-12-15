import { useEffect, useState } from 'react';

import StatusBadge from '../../components/StatusBadge.jsx'
import Pagination from '../../components/Pagination.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { apiRequest } from '../../services/api.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setError('');

      try {
        const response = await apiRequest(`/api/v1/orders?page=${page}`);
        const paginator = response?.data?.orders;

        if (!Array.isArray(paginator?.data)) {
          throw new Error('Unexpected order history response from server.');
        }

        if (active) {
          setOrders(paginator.data);
          setPagination({
            currentPage: Number(paginator.current_page) || 1,
            lastPage: Number(paginator.last_page) || 1,
          });
        }
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              'Unable to load your orders. Please try again.'
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, [page]);

  return (
    <CustomerLayout>
      <div className="page-heading"><h1>My orders</h1></div>
      {loading && <p>Loading your orders...</p>}
      {error && <p role="alert" className="error-message">{error}</p>}

      {!loading && !error && orders.length === 0 && (
        <div className="panel"><p>You have no orders yet.</p></div>
      )}

      {!loading && !error && orders.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{new Date(order.created_at).toLocaleDateString()}</td>
                    <td>{Array.isArray(order.items) ? order.items.length : '—'}</td>
                    <td>{formatCurrency(order.total_amount)}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td><a href={`#/orders/${order.id}`}>View Details</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination.lastPage > 1 && (
            <Pagination
              currentPage={pagination.currentPage}
              lastPage={pagination.lastPage}
              onPageChange={setPage}
              ariaLabel="Order pages"
            />
          )}
        </>
      )}
    </CustomerLayout>
  )
}

export default CustomerOrdersPage
