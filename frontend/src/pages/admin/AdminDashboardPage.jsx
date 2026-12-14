import AdminLayout from '../../layouts/AdminLayout.jsx'
import { orders, products } from '../../data/mockData.js'

function AdminDashboardPage() {
  const pendingOrders = orders.filter((order) => order.status === 'Processing').length

  return (
    <AdminLayout>
      <div className="page-heading"><div><h1>Dashboard</h1><p>Store overview</p></div></div>
      <section className="summary-cards">
        <article className="panel"><p>Total products</p><strong>{products.length}</strong></article>
        <article className="panel"><p>Total orders</p><strong>{orders.length}</strong></article>
        <article className="panel"><p>Pending orders</p><strong>{pendingOrders}</strong></article>
      </section>
      <p className="muted-text">Summary values use local sample data.</p>
    </AdminLayout>
  )
}

export default AdminDashboardPage
