import Pagination from '../../components/Pagination.jsx'
import ProductGrid from '../../components/ProductGrid.jsx'
import SearchBar from '../../components/SearchBar.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { products } from '../../data/mockData.js'

function CatalogPage() {
  return (
    <CustomerLayout>
      <div className="page-heading">
        <div>
          <h1>Shop all products</h1>
          <p>Browse the products in our store.</p>
        </div>
      </div>
      <section className="catalog-controls" aria-label="Product filters">
        <SearchBar />
        <div className="form-field">
          <label htmlFor="min-price">Minimum price</label>
          <input id="min-price" type="number" min="0" placeholder="$0" />
        </div>
        <div className="form-field">
          <label htmlFor="max-price">Maximum price</label>
          <input id="max-price" type="number" min="0" placeholder="No limit" />
        </div>
        <div className="form-field">
          <label htmlFor="sort-products">Sort by</label>
          <select id="sort-products" defaultValue="featured">
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="name">Name</option>
          </select>
        </div>
      </section>
      <p className="muted-text">Filter and sort controls are visual placeholders.</p>
      <ProductGrid products={products.filter((product) => product.active)} />
      <Pagination />
    </CustomerLayout>
  )
}

export default CatalogPage
