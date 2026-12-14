function Header() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#/catalog">Simple Store</a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#/catalog">Shop</a>
          <a href="#/orders">My Orders</a>
          <a href="#/cart">Cart</a>
          <a href="#/admin">Admin</a>
          <a href="#/login">Log in</a>
        </nav>
      </div>
    </header>
  )
}

export default Header
