import React from 'react';

function SearchBar({ value, onChange, placeholder = 'Search', label = 'Search records' }) {
  return (
    <label className="search-field">
      <span className="sr-only">{label}</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

export default SearchBar;
