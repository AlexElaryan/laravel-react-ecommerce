import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { cartItems, formatCurrency, products } from '../../data/mockData.js'

function CheckoutPage() {
  return (
    <CustomerLayout>
      <div className="page-heading"><h1>Checkout</h1></div>
      <div className="checkout-layout">
        <section className="panel">
          <h2>Order summary</h2>
          {cartItems.map((item) => {
            const product = products.find((entry) => entry.id === item.productId)
            return (
              <div className="summary-row" key={item.productId}>
                <span>{product.title} × {item.quantity}</span>
                <span>{formatCurrency(product.price * item.quantity)}</span>
              </div>
            )
          })}
          <div className="summary-row summary-total"><strong>Total</strong><strong>{formatCurrency(80)}</strong></div>
        </section>
        <section className="panel">
          <h2>Delivery details</h2>
          <p className="muted-text">This demo does not collect or submit delivery information.</p>
          <button type="button">Place Order</button>
        </section>
      </div>
    </CustomerLayout>
  )
}

export default CheckoutPage
