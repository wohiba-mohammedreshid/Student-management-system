import React from 'react';

function LoadingSkeleton({ label = 'Loading content', variant = 'cards', count = 4 }) {
  return <div className={`loading-skeleton loading-skeleton-${variant}`} role="status" aria-label={label}>
    {variant === 'rows' ? Array.from({ length: count }, (_, index) => <div className="skeleton-row" key={index}><i /><span><b /><b /></span><i /><i /></div>) : variant === 'table' ? <><div className="skeleton-table-head" />{Array.from({ length: count }, (_, index) => <div className="skeleton-table-row" key={index}><i /><i /><i /><i /></div>)}</> : Array.from({ length: count }, (_, index) => <div className="skeleton-card" key={index}><i /><b /><span /><span /></div>)}
    <span className="sr-only">{label}</span>
  </div>;
}

export default LoadingSkeleton;
