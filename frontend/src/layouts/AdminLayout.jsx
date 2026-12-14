function AdminLayout({ children }) {
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <a className="brand" href="#/admin">Store Admin</a>
        <nav className="main-nav" aria-label="Admin navigation">
          <a href="#/admin">Dashboard</a>
          <a href="#/admin/products">Products</a>
          <a href="#/admin/orders">Orders</a>
          <a href="#/catalog">View Store</a>
        </nav>
      </header>
      <main className="page-container admin-content">{children}</main>
    </div>
  )
}

export default AdminLayout
