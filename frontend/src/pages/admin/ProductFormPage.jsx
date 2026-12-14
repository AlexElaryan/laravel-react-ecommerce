import FormInput from '../../components/FormInput.jsx'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import { products } from '../../data/mockData.js'

function ProductFormPage() {
  const isEditing = window.location.hash.includes('/edit/')
  const productId = Number(window.location.hash.split('/').at(-1))
  const product = products.find((item) => item.id === productId)

  return (
    <AdminLayout>
      <p><a href="#/admin/products">← Back to products</a></p>
      <section className="form-panel panel">
        <h1>{isEditing ? 'Edit product' : 'Add product'}</h1>
        <p className="muted-text">This form is a placeholder. Changes are not saved.</p>
        <form onSubmit={(event) => event.preventDefault()}>
          <FormInput id="title" label="Title" defaultValue={product?.title} required />
          <div className="form-field">
            <label htmlFor="description">Description</label>
            <textarea id="description" rows="4" defaultValue={product?.description} />
          </div>
          <div className="form-grid">
            <FormInput id="price" label="Price" type="number" min="0" step="0.01" defaultValue={product?.price} required />
            <FormInput id="stock" label="Stock" type="number" min="0" defaultValue={product?.stock} required />
          </div>
          <div className="form-field">
            <label htmlFor="image">Image</label>
            <input id="image" type="file" accept="image/*" />
          </div>
          <label className="checkbox-field">
            <input type="checkbox" defaultChecked={product?.active ?? true} />
            Active product
          </label>
          <button type="submit">{isEditing ? 'Save Changes' : 'Create Product'}</button>
        </form>
      </section>
    </AdminLayout>
  )
}

export default ProductFormPage
