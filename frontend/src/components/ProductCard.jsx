import { formatCurrency } from '../data/mockData.js'

function ProductCard({ product, addToCart }) {
  return (
    <article className="product-card">
      <a className="product-image" href={`#/products/${product.id}`} aria-label={`View ${product.title}`}>
        Product image
      </a>
      <div className="product-card-content">
        <h2><a href={`#/products/${product.id}`}>{product.title}</a></h2>
        <p className="product-price">{formatCurrency(product.price)}</p>
        <p className={product.stock > 0 ? 'stock-available' : 'stock-unavailable'}>
          {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
        </p>
        <button onClick={() => addToCart(product)} type="button" disabled={product.stock === 0}>Add to Cart</button>
      </div>
    </article>
  )
}

export default ProductCard
