import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { DocumentTextIcon, ArrowRightIcon } from '@heroicons/react/24/outline';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/payments/invoices/me')
      .then((res) => setInvoices(res.data.data))
      .catch(() => toast.error('Failed to load invoices.'))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-ET', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  // Subscription IDs that already have a pending invoice (resubmitted)
  const pendingSubscriptionIds = new Set(
    invoices.filter((i) => i.status === 'pending').map((i) => i.subscription_id)
  );

  if (loading) return <LoadingSpinner text="Loading invoices..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Invoices</h1>
        <p className="text-gray-500 mt-1">Track all your payment history</p>
      </div>

      {invoices.length === 0 ? (
        <div className="card text-center py-16">
          <DocumentTextIcon className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-600 mb-2">No invoices yet</h3>
          <p className="text-sm text-gray-400 mb-6">Subscribe to a plan to get started.</p>
          <Link to="/app/plans" className="btn-primary inline-flex items-center gap-2">
            View Plans <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {invoices.map((inv) => (
            <div key={inv.id} className="card hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-sm font-bold text-gray-800">{inv.invoice_id}</span>
                    <StatusBadge status={inv.status} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-gray-400 text-xs">Plan</p>
                      <p className="font-medium capitalize text-gray-800">{inv.plan_name}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Cycle</p>
                      <p className="font-medium capitalize text-gray-800">{inv.billing_cycle}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Method</p>
                      <p className="font-medium capitalize text-gray-800">
                        {inv.payment_method === 'bank_transfer' ? 'Bank Transfer' : 'Telebirr'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Date</p>
                      <p className="font-medium text-gray-800">{formatDate(inv.created_at)}</p>
                    </div>
                  </div>
                  {inv.admin_note && inv.status === 'rejected' && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                      <p className="text-xs text-red-700">
                        <strong>Rejection reason:</strong> {inv.admin_note}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-3">
                  <span className="text-2xl font-extrabold text-gray-900">{inv.amount} ETB</span>
                  {inv.receipt_image && (
                    <a
                      href={`${API_BASE}/uploads/${inv.receipt_image}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-amber-600 hover:underline font-medium"
                    >
                      View Receipt →
                    </a>
                  )}
                  {inv.status === 'rejected' && (
                    pendingSubscriptionIds.has(inv.subscription_id) ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                        Awaiting review…
                      </span>
                    ) : (
                      <Link
                        to={`/app/payment/${inv.subscription_id}`}
                        className="btn-primary text-sm py-1.5 px-4"
                      >
                        Resubmit
                      </Link>
                    )
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
