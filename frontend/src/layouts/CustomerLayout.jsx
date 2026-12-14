import Header from '../components/Header.jsx'

function CustomerLayout({ children }) {
  return (
    <>
      <Header />
      <main className="page-container">{children}</main>
      <footer className="site-footer">Simple Store · Static frontend demo</footer>
    </>
  )
}

export default CustomerLayout
