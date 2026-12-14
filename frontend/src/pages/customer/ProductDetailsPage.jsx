import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { formatCurrency, products } from '../../data/mockData.js'

function ProductDetailsPage() {
  const productId = Number(window.location.hash.split('/').at(-1))
  const product = products.find((item) => item.id === productId) || products[0]

  return (
    <CustomerLayout>
      <p><a href="#/catalog">← Back to products</a></p>
      <section className="product-detail">
        <div className="product-image detail-image">Product image</div>
        <div className="product-detail-content">
          <h1>{product.title}</h1>
          <p className="product-price detail-price">{formatCurrency(product.price)}</p>
          <p>{product.description}</p>
          <p className={product.stock > 0 ? 'stock-available' : 'stock-unavailable'}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </p>
          <div className="detail-actions">
            <div className="form-field quantity-field">
              <label htmlFor="product-quantity">Quantity</label>
              <input id="product-quantity" type="number" min="1" defaultValue="1" />
            </div>
            <button type="button" disabled={product.stock === 0}>Add to Cart</button>
          </div>
          <p className="muted-text">Cart actions are not connected in this demo.</p>
        </div>
      </section>
    </CustomerLayout>
  )
}

export default ProductDetailsPage
