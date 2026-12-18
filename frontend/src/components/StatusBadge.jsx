export default function StatusBadge({ status, showDot = true, className = '' }) {
  const normalized = String(status || '').toUpperCase();

  const metaMap = {
    PENDING: { label: 'Pending', cls: 'status-pending' },
    APPROVED: { label: 'Approved', cls: 'status-approved' },
    REJECTED: { label: 'Rejected', cls: 'status-rejected' },
    RETURNED: { label: 'Returned', cls: 'status-returned' },
    CLOSED: { label: 'Closed', cls: 'status-closed' },
    LOST: { label: 'Lost', cls: 'type-lost' },
    FOUND: { label: 'Found', cls: 'type-found' },
    ACTIVE: { label: 'Active', cls: 'status-approved' },
    INACTIVE: { label: 'Inactive', cls: 'status-rejected' },
  };

  const info = metaMap[normalized] || {
    label: status || 'Unknown',
    cls: 'status-closed',
  };

  return (
    <span className={`slf-badge ${info.cls} ${className}`}>
      {showDot && <span className="slf-badge-dot" />}
      {info.label}
    </span>
  );
}

