import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline';


const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function AdminPaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [approveNote, setApproveNote] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  useEffect(() => {
    api.get(`/admin/payments/${id}`)
      .then((res) => setPayment(res.data.data))
      .catch(() => { toast.error('Payment not found.'); navigate('/admin/payments'); })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleApprove = async () => {
    setActionLoading('approve');
    try {
      await api.put(`/admin/payments/${id}/approve`, { admin_note: approveNote || null });
      toast.success('Payment approved! Subscription is now active.');
      navigate('/admin/payments');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!rejectNote.trim()) {
      toast.error('Please provide a rejection reason.');
      return;
    }
    setActionLoading('reject');
    try {
      await api.put(`/admin/payments/${id}/reject`, { admin_note: rejectNote });
      toast.success('Payment rejected.');
      navigate('/admin/payments');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject.');
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleString('en-ET', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

  if (loading) return <LoadingSpinner text="Loading payment details..." />;
  if (!payment) return null;

  const isPending = payment.status === 'pending';
  const isApproved = payment.status === 'approved';
  const canAct = isPending || isApproved;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate('/admin/payments')}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeftIcon className="w-4 h-4" /> Back to Payments
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Review</h1>
          <p className="text-gray-500 font-mono text-sm mt-0.5">{payment.invoice_id}</p>
        </div>
        <StatusBadge status={payment.status} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* User info */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Customer Details</h3>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Name</dt>
              <dd className="font-medium text-gray-900">{payment.user_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Email</dt>
              <dd className="font-medium text-gray-900">{payment.user_email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Phone</dt>
              <dd className="font-medium text-gray-900">{payment.user_phone || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Business</dt>
              <dd className="font-medium text-gray-900">{payment.business_name || '—'}</dd>
            </div>
          </dl>
        </div>

        {/* Subscription info */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Subscription Details</h3>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Plan</dt>
              <dd className="font-semibold capitalize text-gray-900">{payment.plan_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Billing Cycle</dt>
              <dd className="font-medium capitalize text-gray-900">{payment.billing_cycle}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Amount</dt>
              <dd className="text-xl font-extrabold text-gray-900">{payment.amount} ETB</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Submitted</dt>
              <dd className="font-medium text-gray-900">{formatDate(payment.created_at)}</dd>
            </div>
          </dl>
        </div>

        {/* Payment proof */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Payment Proof</h3>
          <dl className="space-y-3 text-sm mb-4">
            <div className="flex justify-between">
              <dt className="text-gray-500">Method</dt>
              <dd className="font-medium capitalize text-gray-900">
                {payment.payment_method === 'bank_transfer' ? '🏦 Bank Transfer' : '📱 Telebirr'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Transaction Ref</dt>
              <dd className="font-mono font-bold text-gray-900">{payment.transaction_reference || '—'}</dd>
            </div>
          </dl>

          {payment.receipt_image ? (
            <a
              href={`${API_BASE}/uploads/${payment.receipt_image}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <img
                src={`${API_BASE}/uploads/${payment.receipt_image}`}
                alt="Payment receipt"
                className="w-full rounded-lg border border-gray-200 hover:opacity-90 transition-opacity cursor-zoom-in"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <p className="text-xs text-amber-600 text-center mt-2">Click to open full size</p>
            </a>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 bg-gray-50 rounded-lg border border-dashed border-gray-200">
              <PhotoIcon className="w-8 h-8 text-gray-300" />
              <p className="text-xs text-gray-400 mt-1">No receipt uploaded</p>
            </div>
          )}
        </div>

        {/* Review info (if already reviewed) */}
        {!isPending && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Review Details</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Reviewed By</dt>
                <dd className="font-medium text-gray-900">{payment.reviewed_by_name || '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Reviewed At</dt>
                <dd className="font-medium text-gray-900">{formatDate(payment.reviewed_at)}</dd>
              </div>
              {payment.admin_note && (
                <div>
                  <dt className="text-gray-500 mb-1">Note</dt>
                  <dd className={`p-3 rounded-lg text-sm ${payment.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                    {payment.admin_note}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      {/* Action panel — pending: approve or reject | approved: undo (reject) */}
      {canAct && (
        <div className={`card border-2 ${isPending ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
          <h3 className={`font-semibold mb-4 ${isPending ? 'text-amber-900' : 'text-red-900'}`}>
            {isPending ? 'Admin Action Required' : 'Undo Approval'}
          </h3>

          {isPending && !showRejectForm && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Approval Note (optional)
                </label>
                <input
                  type="text"
                  className="input-field bg-white"
                  placeholder="e.g. Payment verified successfully"
                  value={approveNote}
                  onChange={(e) => setApproveNote(e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleApprove}
                  disabled={actionLoading === 'approve'}
                  className="btn-success flex items-center gap-2 flex-1 justify-center"
                >
                  <CheckCircleIcon className="w-5 h-5" />
                  {actionLoading === 'approve' ? 'Approving...' : 'Approve Payment'}
                </button>
                <button
                  onClick={() => setShowRejectForm(true)}
                  className="btn-danger flex items-center gap-2 flex-1 justify-center"
                >
                  <XCircleIcon className="w-5 h-5" />
                  Reject Payment
                </button>
              </div>
            </div>
          )}

          {(isApproved || (isPending && showRejectForm)) && (
            <div className="space-y-4">
              {isApproved && (
                <div className="p-3 bg-white border border-red-200 rounded-lg text-sm text-red-700">
                  ⚠️ This will <strong>revoke the active subscription</strong> and revert it back to pending payment.
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isApproved ? 'Reason for Undoing Approval *' : 'Rejection Reason *'}
                </label>
                <textarea
                  className="input-field bg-white resize-none"
                  rows={3}
                  placeholder="e.g. Approved by mistake, transaction reference mismatch..."
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleReject}
                  disabled={actionLoading === 'reject'}
                  className="btn-danger flex items-center gap-2 flex-1 justify-center"
                >
                  <XCircleIcon className="w-5 h-5" />
                  {actionLoading === 'reject'
                    ? 'Processing...'
                    : isApproved ? 'Confirm — Undo Approval' : 'Confirm Rejection'}
                </button>
                {isPending && (
                  <button
                    onClick={() => setShowRejectForm(false)}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
