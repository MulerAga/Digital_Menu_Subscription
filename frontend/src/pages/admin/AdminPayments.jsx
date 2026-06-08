import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline';

const STATUS_FILTERS = ['all', 'pending', 'approved', 'rejected'];

export default function AdminPayments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);

  const statusFilter = searchParams.get('status') || 'all';
  const page = parseInt(searchParams.get('page') || '1');

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const { data } = await api.get(`/admin/payments?${params}`);
      setPayments(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const setFilter = (status) => {
    setSearchParams(status === 'all' ? {} : { status });
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-ET', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payment Management</h1>
        <p className="text-gray-500 mt-1">Review and approve or reject payments</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <FunnelIcon className="w-4 h-4 text-gray-400" />
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${
              statusFilter === s
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading payments..." />
      ) : payments.length === 0 ? (
        <div className="card text-center py-16">
          <MagnifyingGlassIcon className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500">No payments found.</p>
        </div>
      ) : (
        <>
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Invoice ID', 'User', 'Plan', 'Amount', 'Method', 'Status', 'Date', 'Action'].map((h) => (
                      <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-gray-700">{p.invoice_id}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-800 whitespace-nowrap">{p.user_name}</p>
                        <p className="text-xs text-gray-400">{p.business_name}</p>
                      </td>
                      <td className="py-3 px-4 capitalize font-medium text-gray-700">{p.plan_name}</td>
                      <td className="py-3 px-4 font-semibold text-gray-900 whitespace-nowrap">{p.amount} ETB</td>
                      <td className="py-3 px-4 capitalize text-gray-600 whitespace-nowrap">
                        {p.payment_method === 'bank_transfer' ? 'Bank' : 'Telebirr'}
                      </td>
                      <td className="py-3 px-4"><StatusBadge status={p.status} /></td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{formatDate(p.created_at)}</td>
                      <td className="py-3 px-4">
                        <Link
                          to={`/admin/payments/${p.id}`}
                          className="text-amber-600 hover:text-amber-700 font-medium text-xs whitespace-nowrap"
                        >
                          Review →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {payments.length} of {pagination.total} payments
              </p>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setSearchParams({ status: statusFilter, page: page - 1 })}
                  className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="flex items-center px-3 text-sm text-gray-600">
                  {page} / {pagination.pages}
                </span>
                <button
                  disabled={page >= pagination.pages}
                  onClick={() => setSearchParams({ status: statusFilter, page: page + 1 })}
                  className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
