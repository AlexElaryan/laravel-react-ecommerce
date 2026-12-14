import StatusBadge from '../../components/StatusBadge.jsx'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import { formatCurrency, orders } from '../../data/mockData.js'

function AdminOrderDetailsPage() {
  const orderId = window.location.hash.split('/').at(-1)
  const order = orders.find((item) => item.id === orderId) || orders[0]

  return (
    <AdminLayout>
      <p><a href="#/admin/orders">← Back to orders</a></p>
      <div className="page-heading">
        <div><h1>Order {order.id}</h1><p>{order.customer} · {order.email} · {order.date}</p></div>
        <StatusBadge status={order.status} />
      </div>
      <section className="panel">
        <div className="detail-status">
          <label htmlFor="order-status">Order status</label>
          <select id="order-status" defaultValue={order.status}>
            <option>Processing</option>
            <option>Shipped</option>
            <option>Delivered</option>
            <option>Cancelled</option>
          </select>
          <button type="button">Update Status</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th></tr></thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.title}</td><td>{formatCurrency(item.price)}</td><td>{item.quantity}</td>
                  <td>{formatCurrency(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="cart-total"><span>Order total</span><strong>{formatCurrency(order.total)}</strong></div>
        <p className="muted-text">Status changes are not saved in this demo.</p>
      </section>
    </AdminLayout>
  )
}

export default AdminOrderDetailsPage
