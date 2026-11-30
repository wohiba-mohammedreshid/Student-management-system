import React from 'react';

function Pagination({ currentPage, totalItems, itemsPerPage, onPageChange }) {
  const pageCount = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  return (
    <div className="pagination" aria-label="Student list pages">
      <button type="button" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1}>Previous</button>
      <span>Page {currentPage} of {pageCount}</span>
      <button type="button" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= pageCount}>Next</button>
    </div>
  );
}

export default Pagination;
