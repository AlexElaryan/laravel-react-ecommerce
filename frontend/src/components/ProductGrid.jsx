import ProductCard from './ProductCard.jsx'

function ProductGrid({ products, addToCart }) {
  return (
    <div className="product-grid">
      {products.map((product) => <ProductCard key={product.id} product={product} addToCart={addToCart} />)}
    </div>
  )
}

export default ProductGrid
