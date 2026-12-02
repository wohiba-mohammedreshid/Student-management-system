import React from 'react';

function MetricCard({ label, value, detail, icon: Icon, tone = 'blue', className = '' }) {
  return <article className={`shared-metric-card shared-metric-${tone} ${className}`}><span className="shared-metric-icon">{Icon && <Icon size={18} aria-hidden="true" />}</span><span className="shared-metric-label">{label}</span><strong className="shared-metric-value">{value}</strong>{detail && <small className="shared-metric-detail">{detail}</small>}</article>;
}

export default MetricCard;
