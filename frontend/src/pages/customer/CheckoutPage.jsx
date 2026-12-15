import { useRef, useState } from 'react';

import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { useCart } from '../../contexts/CartContext.jsx';
import { apiRequest } from '../../services/api.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

function CheckoutPage() {
  const { cart, loading, error: cartError, refreshCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [error, setError] = useState('');
  const submittingRef = useRef(false);
  const cartItems = cart?.items ?? [];
  const hasItems = cartItems.length > 0;
  const cartTotal = cart?.total_amount ?? cart?.total ?? 0;

  async function handlePlaceOrder() {
    if (submittingRef.current || !hasItems) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError('');

    try {
      const response = await apiRequest('/api/v1/orders', {
        method: 'POST',
      });

      setOrderSubmitted(true);
      const orderId = response?.data?.order?.id;

      try {
        await refreshCart();
      } catch (refreshError) {
        setError(
          `Order placed, but the cart could not be refreshed: ${
            getApiErrorMessage(refreshError, 'Please reload your cart.')
          }`
        );
      }

      if (!orderId) {
        setError(
          'The order was placed, but the server did not return its order ID. ' +
          'Check your order history before trying again.'
        );
        return;
      }

      window.location.hash = `/orders/${orderId}`;
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Unable to place your order. Please try again.'
        )
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <CustomerLayout>
      <div className="page-heading"><h1>Checkout</h1></div>
      <div className="checkout-layout">
        <section className="panel">
          <h2>Order summary</h2>
          {loading ? (
            <p>Loading your cart...</p>
          ) : cartItems.map((item) => (
            <div className="summary-row" key={item.id}>
              <span>
                {item.product?.title ?? 'Product unavailable'} × {item.quantity}
                {' · '}{formatCurrency(item.product?.price ?? 0)} each
              </span>
              <strong>{formatCurrency(item.subtotal)}</strong>
            </div>
          ))}
          {!loading && hasItems && (
            <div className="summary-row summary-total">
              <strong>Total</strong>
              <strong>{formatCurrency(cartTotal)}</strong>
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Place your order</h2>
          <p className="muted-text">
            Your order will be created as pending. Payment is not collected here.
          </p>

          {(cartError || error) && (
            <p role="alert" className="error-message">
              {error || cartError}
            </p>
          )}

          {!loading && !cartError && !hasItems && (
            <>
              <p>Your cart is empty.</p>
              <a className="button-link" href="#/catalog">Continue shopping</a>
            </>
          )}

          <button
            type="button"
            disabled={loading || !hasItems || submitting || orderSubmitted}
            onClick={handlePlaceOrder}
          >
            {submitting
              ? 'Placing order...'
              : orderSubmitted
                ? 'Order placed'
                : 'Place Order'}
          </button>
        </section>
      </div>
    </CustomerLayout>
  )
}

export default CheckoutPage
