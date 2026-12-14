import StatusBadge from '../../components/StatusBadge.jsx'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import { formatCurrency, orders } from '../../data/mockData.js'

function AdminOrdersPage() {
  return (
    <AdminLayout>
      <div className="page-heading"><div><h1>Orders</h1><p>Review customer orders.</p></div></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Order ID</th><th>Customer</th><th>Order date</th><th>Total</th><th>Status</th><th>Details</th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.id}</td>
                <td>{order.customer}<br /><span className="muted-text">{order.email}</span></td>
                <td>{order.date}</td>
                <td>{formatCurrency(order.total)}</td>
                <td><StatusBadge status={order.status} /></td>
                <td><a href={`#/admin/orders/${order.id}`}>View Details</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  )
}

export default AdminOrdersPage
