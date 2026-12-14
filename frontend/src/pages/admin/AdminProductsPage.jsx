import AdminLayout from '../../layouts/AdminLayout.jsx'
import { formatCurrency, products } from '../../data/mockData.js'

function AdminProductsPage() {
  return (
    <AdminLayout>
      <div className="page-heading">
        <div><h1>Products</h1><p>Manage products in the store.</p></div>
        <a className="button-link" href="#/admin/products/new">Add Product</a>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Title</th><th>Price</th><th>Stock</th><th>Active</th><th>Actions</th></tr></thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>{product.title}</td>
                <td>{formatCurrency(product.price)}</td>
                <td>{product.stock}</td>
                <td>{product.active ? 'Active' : 'Inactive'}</td>
                <td className="table-actions">
                  <a href={`#/admin/products/edit/${product.id}`}>Edit</a>
                  <button className="text-button" type="button">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted-text">Product changes are not saved in this demo.</p>
    </AdminLayout>
  )
}

export default AdminProductsPage
