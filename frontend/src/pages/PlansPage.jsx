import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { CheckIcon, StarIcon } from '@heroicons/react/24/solid';

const planIcons = {
  basic: '🌱',
  advanced: '🚀',
  premium: '👑',
};

const planColors = {
  basic: { bg: 'bg-blue-50', border: 'border-blue-200', btn: 'bg-blue-600 hover:bg-blue-700', badge: 'bg-blue-100 text-blue-700' },
  advanced: { bg: 'bg-amber-50', border: 'border-amber-300', btn: 'bg-amber-500 hover:bg-amber-600', badge: 'bg-amber-100 text-amber-700' },
  premium: { bg: 'bg-purple-50', border: 'border-purple-300', btn: 'bg-purple-600 hover:bg-purple-700', badge: 'bg-purple-100 text-purple-700' },
};

export default function PlansPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCycle, setSelectedCycle] = useState('quarterly');
  const [subscribing, setSubscribing] = useState(null);
  const [activeSub, setActiveSub] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [plansRes, subsRes] = await Promise.all([
          api.get('/subscriptions/plans'),
          api.get('/subscriptions/me'),
        ]);
        setPlans(plansRes.data.data);
        const active = subsRes.data.data.find((s) => ['active', 'pending_payment'].includes(s.status));
        setActiveSub(active || null);
      } catch (err) {
        toast.error('Failed to load plans.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubscribe = async (planName) => {
    if (activeSub) {
      if (activeSub.status === 'active') {
        toast.error('You already have an active subscription. Cancel it first.');
        return;
      }
      if (activeSub.status === 'pending_payment') {
        toast.error('You have a pending payment. Complete or cancel it first.');
        navigate('/app/dashboard');
        return;
      }
    }

    setSubscribing(planName);
    try {
      const { data } = await api.post('/subscriptions', {
        plan_name: planName,
        billing_cycle: selectedCycle,
      });
      toast.success('Subscription created! Please complete payment.');
      navigate(`/app/payment/${data.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create subscription.');
    } finally {
      setSubscribing(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading plans..." />;

  const getPrice = (plan) =>
    selectedCycle === 'quarterly' ? plan.quarterly_price : plan.yearly_price;

  const getSavings = (plan) => {
    const quarterly4 = plan.quarterly_price * 4;
    const yearly = plan.yearly_price;
    return quarterly4 - yearly;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription Plans</h1>
        <p className="text-gray-500 mt-1">Choose the plan that fits your business</p>
      </div>

      {/* Active subscription notice */}
      {activeSub && (
        <div className={`p-4 rounded-lg border ${activeSub.status === 'active' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
          <p className="text-sm font-medium">
            {activeSub.status === 'active'
              ? `✅ You have an active ${activeSub.plan_name} plan. Cancel it to switch plans.`
              : `⏳ You have a pending payment for the ${activeSub.plan_name} plan.`}
          </p>
        </div>
      )}

      {/* Billing cycle toggle */}
      <div className="flex items-center justify-center">
        <div className="bg-[#9333EA] rounded-xl p-2 flex gap-4 mb-8">
          {['quarterly', 'yearly'].map((cycle) => (
            <button
              key={cycle}
              onClick={() => setSelectedCycle(cycle)}
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all ${
                selectedCycle === cycle
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-white hover:text-gray-700'
              }`}
            >
              {cycle === 'quarterly' ? 'Quarterly' : 'Yearly'}

            </button>
          ))}
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const colors = planColors[plan.name];
          const isPopular = plan.name === 'advanced';
          const features = typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features;

          return (
            <div
              key={plan.id}
              className={`relative rounded-2xl border-2 p-6 flex flex-col ${colors.bg} ${colors.border} ${
                isPopular ? 'shadow-lg scale-105' : 'shadow-sm'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                    <StarIcon className="w-3 h-3" /> Most Popular
                  </span>
                </div>
              )}

              <div className="mb-4">
                <span className="text-3xl">{planIcons[plan.name]}</span>
                <h3 className="text-xl font-bold text-gray-900 mt-2">{plan.display_name}</h3>
                <div className="mt-3">
                  <span className="text-4xl font-extrabold text-gray-900">{getPrice(plan)}</span>
                  <span className="text-gray-500 ml-1">ETB</span>
                  <span className="text-gray-400 text-sm ml-1">
                    / {selectedCycle === 'quarterly' ? '3 months' : 'year'}
                  </span>
                </div>
                {selectedCycle === 'yearly' && (
                  <p className="text-xs text-green-600 font-medium mt-1">
                    Save {getSavings(plan)} ETB vs quarterly
                  </p>
                )}
              </div>

              {/* Branch limit */}
              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold mb-4 ${colors.badge}`}>
                {plan.branch_limit === null ? '∞ Unlimited Branches' : `${plan.branch_limit} Branch${plan.branch_limit > 1 ? 'es' : ''}`}
              </div>

              {/* Features */}
              <ul className="space-y-2.5 flex-1 mb-6">
                {features?.map((feature, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.name)}
                disabled={subscribing === plan.name || (activeSub?.status === 'active')}
                className={`w-full py-3 rounded-xl text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${colors.btn}`}
              >
                {subscribing === plan.name ? 'Processing...' : 'Subscribe Now'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment methods note */}
      <div className="card text-center">
        <p className="text-sm text-gray-500">
          💳 We accept <strong>Bank Transfer (CBE)</strong> and <strong>Telebirr</strong> payments.
          All payments are manually verified by our team.
        </p>
      </div>
    </div>
  );
}
