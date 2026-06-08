import React from 'react';

const statusConfig = {
  // Subscription statuses
  pending_payment: { label: 'Pending Payment', className: 'badge-pending' },
  active: { label: 'Active', className: 'badge-active' },
  expired: { label: 'Expired', className: 'badge-expired' },
  canceled: { label: 'Canceled', className: 'badge-canceled' },
  // Invoice statuses
  pending: { label: 'Pending', className: 'badge-pending' },
  approved: { label: 'Approved', className: 'badge-approved' },
  rejected: { label: 'Rejected', className: 'badge-rejected' },
};

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || { label: status, className: 'badge-pending' };
  return <span className={config.className}>{config.label}</span>;
}
