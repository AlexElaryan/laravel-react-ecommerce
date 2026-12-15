import { useEffect, useState } from 'react';

import StatusBadge from '../../components/StatusBadge.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { apiRequest } from '../../services/api.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

function CustomerOrderDetailsPage() {
  const orderId = window.location.hash.split('/').at(-1)
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      setLoading(true);
      setError('');
      setNotFound(false);
      setOrder(null);

      try {
        const response = await apiRequest(`/api/v1/orders/${encodeURIComponent(orderId)}`);
        const orderData = response?.data?.order;

        if (!orderData || typeof orderData !== 'object') {
          throw new Error('Unexpected order details response from server.');
        }

        if (active) {
          setOrder(orderData);
        }
      } catch (requestError) {
        if (active) {
          if (requestError.status === 404) {
            setNotFound(true);
          } else {
            setError(
              getApiErrorMessage(
                requestError,
                'Unable to load this order. Please try again.'
              )
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <CustomerLayout>
      <p><a href="#/orders">← Back to orders</a></p>
      {loading && <p>Loading order...</p>}

      {!loading && notFound && (
        <div className="panel"><p>Order not found.</p></div>
      )}

      {!loading && error && (
        <p role="alert" className="error-message">{error}</p>
      )}

      {!loading && order && (
        <>
          <div className="page-heading">
            <div>
              <h1>Order {order.id}</h1>
              <p>Placed on {new Date(order.created_at).toLocaleDateString()}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <section className="panel">
            <h2>Purchased products</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th></tr>
                </thead>
                <tbody>
                  {(order.items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td>{item.product_title}</td>
                      <td>{formatCurrency(item.product_price)}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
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
    </CustomerLayout>
  )
}

export default CustomerOrderDetailsPage
