import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { cartItems, formatCurrency, products } from '../../data/mockData.js'

function CartPage() {
  return (
    <CustomerLayout>
      <div className="page-heading"><h1>Your cart</h1></div>
      <p className="muted-text">This sample cart is static. Quantity and remove controls are placeholders.</p>
      <div className="panel">
        {cartItems.map((item) => {
          const product = products.find((entry) => entry.id === item.productId)
          return (
            <div className="cart-row" key={item.productId}>
              <div className="cart-product">
                <div className="product-image cart-image">Image</div>
                <div>
                  <h2>{product.title}</h2>
                  <p>{formatCurrency(product.price)} each</p>
                </div>
              </div>
              <div className="cart-edit">
                <label htmlFor={`quantity-${item.productId}`}>Quantity</label>
                <input id={`quantity-${item.productId}`} type="number" min="1" defaultValue={item.quantity} />
                <button className="button-secondary" type="button">Remove</button>
              </div>
            </div>
          )
        })}
        <div className="cart-total">
          <span>Cart total</span>
          <strong>{formatCurrency(80)}</strong>
        </div>
        <a className="button-link" href="#/checkout">Proceed to Checkout</a>
      </div>
    </CustomerLayout>
  )
}

export default CartPage
