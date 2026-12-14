function SearchBar({ value, onChange }) {
  return (
    <div className="form-field search-field">
      <label htmlFor="product-search">Search products</label>
      <input id="product-search" type="search" placeholder="Search products..." value={value} onChange={(event) => onChange(event.target.value)}/>
    </div>
  )
}

export default SearchBar
