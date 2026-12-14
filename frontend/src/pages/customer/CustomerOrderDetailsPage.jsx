import StatusBadge from '../../components/StatusBadge.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { formatCurrency, orders } from '../../data/mockData.js'

function CustomerOrderDetailsPage() {
  const orderId = window.location.hash.split('/').at(-1)
  const order = orders.find((item) => item.id === orderId) || orders[0]

  return (
    <CustomerLayout>
      <p><a href="#/orders">← Back to orders</a></p>
      <div className="page-heading">
        <div><h1>Order {order.id}</h1><p>Placed on {order.date}</p></div>
        <StatusBadge status={order.status} />
      </div>
      <section className="panel">
        <h2>Purchased products</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th></tr></thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.title}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="cart-total"><span>Order total</span><strong>{formatCurrency(order.total)}</strong></div>
      </section>
    </CustomerLayout>
  )
}

export default CustomerOrderDetailsPage
