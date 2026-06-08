import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import toast from "react-hot-toast";
import {
  ArrowLeftIcon,
  ClipboardDocumentIcon,
  CheckIcon,
  XMarkIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Plan info passed from landing page Subscribe Now button
  const pendingPlan = location.state?.plan || null;
  const pendingCycle = location.state?.cycle || "quarterly";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    business_name: "",
  });
  const [loading, setLoading] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copied, setCopied] = useState({ email: false, password: false });
  const [showPassword, setShowPassword] = useState(false);
  const [commitAuth, setCommitAuth] = useState(null);

  const handleCopy = (field, value) => {
    navigator.clipboard.writeText(value);
    setCopied((prev) => ({ ...prev, [field]: true }));
    setTimeout(() => setCopied((prev) => ({ ...prev, [field]: false })), 2000);
  };

  const handleProceed = async () => {
    // Now commit auth — this triggers PublicRoute redirect, but we navigate first
    if (commitAuth) commitAuth();
    if (pendingPlan && createdCredentials?.subscriptionId) {
      navigate(`/app/payment/${createdCredentials.subscriptionId}`);
    } else {
      navigate("/app/dashboard");
    }
    setCreatedCredentials(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      const { commitAuth: commit } = await register(payload);
      toast.success("Account created successfully!");

      let subscriptionId = null;
      if (pendingPlan) {
        try {
          const { data } = await api.post("/subscriptions", {
            plan_name: pendingPlan,
            billing_cycle: pendingCycle,
          });
          toast.success("Please complete your payment.");
          subscriptionId = data.data.id;
        } catch {
          // subscription failed, will go to dashboard
        }
      }

      // Store commitAuth so we call it only when user clicks proceed
      setCommitAuth(() => commit);
      // Show credentials popup instead of navigating immediately
      setCreatedCredentials({
        email: form.email,
        password: form.password,
        subscriptionId,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Credentials Modal */}
        {createdCredentials && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckIcon className="w-4 h-4 text-green-600" />
                  </div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Account Created!
                  </h2>
                </div>
                <button
                  onClick={() => {
                    setCreatedCredentials(null);
                    navigate("/login");
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-gray-500 mb-5">
                You can copy your login credentials.
              </p>

              {/* Email */}
              <div className="mb-3">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Email
                </label>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5">
                  <span className="flex-1 text-sm text-gray-800 font-mono break-all">
                    {createdCredentials.email}
                  </span>
                  <button
                    onClick={() =>
                      handleCopy("email", createdCredentials.email)
                    }
                    className="shrink-0 text-gray-400 hover:text-amber-600 transition-colors"
                    title="Copy email"
                  >
                    {copied.email ? (
                      <CheckIcon className="w-4 h-4 text-green-500" />
                    ) : (
                      <ClipboardDocumentIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Password */}
              <div className="mb-6">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Password
                </label>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5">
                  <span className="flex-1 text-sm text-gray-800 font-mono">
                    {showPassword
                      ? createdCredentials.password
                      : "•".repeat(createdCredentials.password.length)}
                  </span>
                  <button
                    onClick={() => setShowPassword((v) => !v)}
                    className="shrink-0 text-gray-400 hover:text-amber-600 transition-colors"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="w-4 h-4" />
                    ) : (
                      <EyeIcon className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() =>
                      handleCopy("password", createdCredentials.password)
                    }
                    className="shrink-0 text-gray-400 hover:text-amber-600 transition-colors"
                    title="Copy password"
                  >
                    {copied.password ? (
                      <CheckIcon className="w-4 h-4 text-green-500" />
                    ) : (
                      <ClipboardDocumentIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                onClick={handleProceed}
                className="btn-primary w-full text-center"
              >
                {createdCredentials.subscriptionId
                  ? "Continue to Payment →"
                  : "Go to Dashboard →"}
              </button>
            </div>
          </div>
        )}

        {/* Back to Home */}

        <div className="text-center mb-8 flex ">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-amber-600 mb-16 transition-colors"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Home
          </Link>
          <div>
            <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-500 rounded-2xl mb-4 shadow-lg">
              <span className="text-white font-bold text-2xl">DM</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
            <p className="text-gray-500 mt-1">
              Start your digital menu journey
            </p>
            {pendingPlan && (
              <div className="mt-3 inline-flex items-center gap-2 bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-full">
                📋 Selected: <span className="capitalize">{pendingPlan}</span>{" "}
                Plan · {pendingCycle}
              </div>
            )}
          </div>
        </div>

        <div className="card shadow-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Owner Full Name *
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Abebe Kebede"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Restaurant / Hotel Name *
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Canoe Restaurant"
                  value={form.business_name}
                  onChange={(e) =>
                    setForm({ ...form, business_name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  className="input-field"
                  placeholder="0912345678 / 0712345678"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password *
                </label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="••••••••"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    setForm({ ...form, confirmPassword: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-center mt-2"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already have an account?{" "}
            <Link
              to="/login"
              state={
                pendingPlan
                  ? { plan: pendingPlan, cycle: pendingCycle }
                  : undefined
              }
              className="text-amber-600 font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
