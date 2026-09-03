import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  BuildingLibraryIcon,
  DevicePhoneMobileIcon,
  PhotoIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

export default function PaymentPage() {
  const { subscriptionId } = useParams();
  const navigate = useNavigate();

  const [subscription, setSubscription] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [method, setMethod] = useState('bank_transfer');
  const [txRef, setTxRef] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subRes, infoRes] = await Promise.all([
          api.get(`/subscriptions/${subscriptionId}`),
          api.get('/payments/info'),
        ]);
        setSubscription(subRes.data.data);
        setPaymentInfo(infoRes.data.data);
      } catch (err) {
        toast.error('Failed to load subscription details.');
        navigate('/app/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [subscriptionId, navigate]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast.error('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB.');
      return;
    }
    setReceiptFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!txRef.trim()) {
      toast.error('Transaction reference is required.');
      return;
    }
    if (!receiptFile) {
      toast.error('Please upload your payment receipt.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('subscription_id', subscriptionId);
      formData.append('payment_method', method);
      formData.append('transaction_reference', txRef.trim());
      formData.append('receipt_image', receiptFile);

      await api.post('/payments/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Payment submitted! Awaiting admin approval.');
      navigate('/app/invoices');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit payment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading payment details..." />;
  if (!subscription) return null;

  if (subscription.status !== 'pending_payment') {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900">No Payment Needed</h2>
        <p className="text-gray-500 mt-2">This subscription is already {subscription.status}.</p>
        <button onClick={() => navigate('/app/dashboard')} className="btn-primary mt-6">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const info = method === 'bank_transfer' ? paymentInfo?.bank_transfer : paymentInfo?.mobile_wallet;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Complete Payment</h1>
        <p className="text-gray-500 mt-1">Submit your payment details for admin verification</p>
        <p className="text-red-400 mt-1 text-xs">If you need to change your subscription plan, please go back to the Dashboard before payment.</p>
      </div>

      {/* Subscription summary */}
      <div className="card bg-amber-50 border border-amber-200">
        <h3 className="font-semibold text-amber-900 mb-3">Order Summary</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-500">Plan</p>
            <p className="font-semibold capitalize text-gray-900">{subscription.plan_name}</p>
          </div>
          <div>
            <p className="text-gray-500">Billing Cycle</p>
            <p className="font-semibold capitalize text-gray-900">{subscription.billing_cycle}</p>
          </div>
          <div>
            <p className="text-gray-500">Branch Limit</p>
            <p className="font-semibold text-gray-900">
              {subscription.branch_limit === null ? 'Unlimited' : subscription.branch_limit}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Amount Due</p>
            <p className="text-2xl font-extrabold text-amber-700">{subscription.price} ETB</p>
          </div>
        </div>
      </div>

      {/* Payment method selector */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Select Payment Method</h3>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMethod('bank_transfer')}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
              method === 'bank_transfer'
                ? 'border-amber-500 bg-amber-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <BuildingLibraryIcon className="w-8 h-8 text-gray-600" />
            <span className="text-sm font-semibold text-gray-800">Bank Transfer</span>
            <span className="text-xs text-gray-500">CBE</span>
          </button>
          <button
            type="button"
            onClick={() => setMethod('mobile_wallet')}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
              method === 'mobile_wallet'
                ? 'border-amber-500 bg-amber-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <DevicePhoneMobileIcon className="w-8 h-8 text-gray-600" />
            <span className="text-sm font-semibold text-gray-800">Mobile Wallet</span>
            <span className="text-xs text-gray-500">Telebirr</span>
          </button>
        </div>
      </div>

      {/* Payment instructions */}
      {info && (
        <div className="card border-l-4 border-l-blue-500 bg-blue-50">
          <h3 className="font-semibold text-blue-900 mb-3">
            {method === 'bank_transfer' ? '🏦 Bank Transfer Instructions' : '📱 Telebirr Instructions'}
          </h3>
          <div className="space-y-2 text-sm">
            {method === 'bank_transfer' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-600">Bank Name</span>
                  <span className="font-semibold text-gray-900">{info.bank_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Account Number</span>
                  <span className="font-mono font-bold text-gray-900 text-base">{info.account_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Account Holder</span>
                  <span className="font-semibold text-gray-900">{info.account_holder}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-gray-600">Telebirr Number</span>
                <span className="font-mono font-bold text-gray-900 text-base">{info.phone_number}</span>
              </div>
            )}
            <div className="mt-3 p-3 bg-white rounded-lg border border-blue-200">
              <p className="text-blue-700 font-medium">
                💡 Transfer exactly <strong>{subscription.price} ETB</strong> and save your transaction reference.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Submission form */}
      <form onSubmit={handleSubmit} className="card space-y-5">
        <h3 className="font-semibold text-gray-900">Submit Payment Proof</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Transaction Reference Number *
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. FT2312345678 or TXN-XXXXXXXX"
            value={txRef}
            onChange={(e) => setTxRef(e.target.value)}
            required
          />
          <p className="text-xs text-gray-400 mt-1">
            Enter the reference number from your bank receipt or Telebirr confirmation.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Receipt Screenshot *
          </label>
          <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition-colors">
            {previewUrl ? (
              <img src={previewUrl} alt="Receipt preview" className="h-full w-full object-contain rounded-xl p-1" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-gray-400">
                <PhotoIcon className="w-10 h-10" />
                <span className="text-sm">Click to upload receipt image</span>
                <span className="text-xs">JPEG, PNG, WebP · Max 5MB</span>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
          {receiptFile && (
            <p className="text-xs text-green-600 mt-1">✅ {receiptFile.name} selected</p>
          )}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full text-center">
          {submitting ? 'Submitting...' : 'Submit Payment for Review'}
        </button>
      </form>
    </div>
  );
}
