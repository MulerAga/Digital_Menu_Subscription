import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  CreditCardIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowRightIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';

export default function DashboardPage() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const fetchData = async () => {
    try {
      const [subRes, invRes] = await Promise.all([
        api.get('/subscriptions/me'),
        api.get('/payments/invoices/me'),
      ]);
      setSubscriptions(subRes.data.data);
      setInvoices(invRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCancel = async (subId) => {
    setCanceling(true);
    try {
      await api.put(`/subscriptions/${subId}/cancel`);
      toast.success('Subscription canceled.');
      setShowConfirm(false);
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel.');
    } finally {
      setCanceling(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const activeSub = subscriptions.find((s) => s.status === 'active');
  const pendingSub = subscriptions.find((s) => s.status === 'pending_payment');
  const pendingInvoice = invoices.find((i) => i.status === 'pending');

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-ET', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, {user?.name}</p>
      </div>

      {/* Active subscription banner */}
      {activeSub ? (
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <CheckCircleIcon className="w-5 h-5" />
                <span className="text-sm font-medium opacity-90">Active Subscription</span>
              </div>
              <h2 className="text-2xl font-bold capitalize">{activeSub.plan_name} Plan</h2>
              <p className="opacity-80 mt-1 text-sm">
                {activeSub.billing_cycle === 'quarterly' ? 'Quarterly' : 'Yearly'} · {activeSub.price} ETB
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-80">Expires</p>
              <p className="font-semibold">{formatDate(activeSub.end_date)}</p>
              <p className="text-xs opacity-70 mt-1">
                {activeSub.branch_limit === null ? 'Unlimited' : activeSub.branch_limit} branch{activeSub.branch_limit !== 1 ? 'es' : ''}
              </p>
            </div>
          </div>
        </div>
      ) : pendingSub ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <ClockIcon className="w-8 h-8 text-amber-500 flex-shrink-0" />
              <div>
                <p className="font-semibold text-amber-800">Payment Pending</p>
                <p className="text-sm text-amber-600 capitalize">
                  {pendingSub.plan_name} Plan · {pendingSub.billing_cycle} · {pendingSub.price} ETB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!pendingInvoice && (
                <Link
                  to={`/app/payment/${pendingSub.id}`}
                  className="btn-primary text-sm flex items-center gap-1"
                >
                  Pay Now <ArrowRightIcon className="w-4 h-4" />
                </Link>
              )}
              {pendingInvoice && (
                <span className="text-sm text-amber-700 font-medium">Awaiting admin review</span>
              )}
              <button
                onClick={() => setShowConfirm(true)}
                className="flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700 border border-red-200 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
              >
                <XCircleIcon className="w-4 h-4" /> Cancel
              </button>
            </div>
          </div>

          {/* Inline confirmation */}
          {showConfirm && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm font-semibold text-red-800 mb-3">
                Are you sure you want to cancel this subscription?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleCancel(pendingSub.id)}
                  disabled={canceling}
                  className="btn-danger text-sm py-1.5 px-4"
                >
                  {canceling ? 'Canceling...' : 'Yes, Cancel'}
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  className="btn-secondary text-sm py-1.5 px-4"
                >
                  Keep It
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <CreditCardIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-700 mb-1">No Active Subscription</h3>
          <p className="text-sm text-gray-500 mb-4">Subscribe to a plan to access all features.</p>
          <Link to="/app/plans" className="btn-primary inline-flex items-center gap-2">
            View Plans <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <p className="text-sm text-gray-500">Total Subscriptions</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{subscriptions.filter(s => s.status !== 'canceled').length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Total Invoices</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{invoices.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Total Paid</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {invoices.filter((i) => i.status === 'approved').reduce((sum, i) => sum + parseFloat(i.amount), 0)} ETB
          </p>
        </div>
      </div>

      {/* Recent invoices */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Recent Invoices</h3>
          <Link to="/app/invoices" className="text-sm text-amber-600 hover:underline font-medium">
            View all
          </Link>
        </div>
        {invoices.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No invoices yet.</p>
        ) : (
          <div className="space-y-3">
            {invoices.slice(0, 5).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{inv.invoice_id}</p>
                  <p className="text-xs text-gray-500 capitalize">{inv.plan_name} · {inv.billing_cycle}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">{inv.amount} ETB</p>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
