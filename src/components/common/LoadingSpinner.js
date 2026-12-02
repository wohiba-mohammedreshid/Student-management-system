import React from 'react';

function LoadingSpinner() {
  return <div className="loading-state" role="status"><span className="spinner" aria-hidden="true" />Loading students…</div>;
}

export default LoadingSpinner;
