import StatusBadge from '../../components/StatusBadge.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { formatCurrency, orders } from '../../data/mockData.js'

function CustomerOrdersPage() {
  return (
    <CustomerLayout>
      <div className="page-heading"><h1>My orders</h1></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Order ID</th><th>Date</th><th>Total</th><th>Status</th><th>Details</th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.id}</td>
                <td>{order.date}</td>
                <td>{formatCurrency(order.total)}</td>
                <td><StatusBadge status={order.status} /></td>
                <td><a href={`#/orders/${order.id}`}>View Details</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CustomerLayout>
  )
}

export default CustomerOrdersPage
