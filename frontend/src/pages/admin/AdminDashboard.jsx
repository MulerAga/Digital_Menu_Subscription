import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  ClockIcon,
  CheckCircleIcon,
  UsersIcon,
  CurrencyDollarIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard')
      .then((res) => setStats(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const statCards = [
    {
      label: 'Pending Payments Approval',
      value: stats?.pending_payments ?? 0,
      icon: ClockIcon,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      link: '/admin/payments?status=pending',
    },
    {
      label: 'Active Subscriptions',
      value: stats?.active_subscriptions ?? 0,
      icon: CheckCircleIcon,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Total Users',
      value: stats?.total_users ?? 0,
      icon: UsersIcon,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      link: '/admin/users',
    },
    {
      label: 'Total Revenue',
      value: `${stats?.total_revenue ?? 0} ETB`,
      icon: CurrencyDollarIcon,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ];

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-ET', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of platform activity</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg, link }) => (
          <div key={label} className="card">
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2.5 rounded-xl ${bg}`}>
                <Icon className={`w-6 h-6 ${color}`} />
              </div>
              {link && (
                <Link to={link} className="text-xs text-gray-400 hover:text-gray-600">
                  View →
                </Link>
              )}
            </div>
            <p className="text-2xl font-extrabold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Recent payments */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-semibold text-gray-900">Recent Payments</h3>
          <Link to="/admin/payments" className="text-sm text-amber-600 hover:underline font-medium flex items-center gap-1">
            View all <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!stats?.recent_payments?.length ? (
          <p className="text-sm text-gray-400 text-center py-8">No payments yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">User</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Plan</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Amount</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_payments.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-3">
                      <p className="font-medium text-gray-800">{p.user_name}</p>
                      <p className="text-xs text-gray-400">{p.business_name}</p>
                    </td>
                    <td className="py-3 px-3 capitalize font-medium text-gray-700">{p.plan_name}</td>
                    <td className="py-3 px-3 font-semibold text-gray-900">{p.amount} ETB</td>
                    <td className="py-3 px-3"><StatusBadge status={p.status} /></td>
                    <td className="py-3 px-3 text-gray-500">{formatDate(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
