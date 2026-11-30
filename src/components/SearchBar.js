import React from 'react';

function SearchBar({ value, onChange, placeholder = 'Search' }) {
  return (
    <label className="search-field">
      <span className="sr-only">Search students</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

export default SearchBar;
