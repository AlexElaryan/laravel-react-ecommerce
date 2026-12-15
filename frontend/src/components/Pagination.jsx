function Pagination({ currentPage, lastPage, onPageChange, ariaLabel = 'Product pages' }) {
  return (
    <nav className="pagination" aria-label={ariaLabel}>
      <button type="button" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1}>Previous</button>
      <span>Page {currentPage} of {lastPage}</span>
      <button type="button" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= lastPage}>Next</button>
    </nav>
  )
}

export default Pagination
