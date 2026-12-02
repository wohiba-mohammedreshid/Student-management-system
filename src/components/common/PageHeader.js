import React from 'react';

function PageHeader({ eyebrow, title, description, actions, className = '' }) {
  return <header className={`shared-page-header ${className}`}><div>{eyebrow && <span className="shared-page-eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="shared-page-actions">{actions}</div>}</header>;
}

export default PageHeader;
