import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import toast from "react-hot-toast";
import {
  ArrowLeftIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Plan info passed from landing page Subscribe Now button
  const pendingPlan = location.state?.plan || null;
  const pendingCycle = location.state?.cycle || "quarterly";

  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (user.role !== "admin" && user.role !== "superadmin") {
        toast.error("Access denied. Admins only.");

        // Optional: clear token/session if already saved
        localStorage.removeItem("token");

        return;
      }
      toast.success(`Welcome back, ${user.name}!`);

      if (user.role === "superadmin") {
        navigate("/admin");
        return;
      }

      // If user came from a plan card, create subscription and go to payment
      if (pendingPlan) {
        try {
          const { data } = await api.post("/subscriptions", {
            plan_name: pendingPlan,
            billing_cycle: pendingCycle,
          });
          toast.success("Subscription created! Please complete payment.");
          navigate(`/app/payment/${data.data.id}`);
        } catch (err) {
          const msg = err.response?.data?.message || "";
          toast.error(msg || "Failed to create subscription.");
          navigate("/app/dashboard");
        }
      } else {
        navigate("/app/dashboard");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back to Home */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-amber-600 mb-6 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Home
        </Link>
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-500 rounded-2xl mb-4 shadow-lg">
            <span className="text-white font-bold text-2xl">DM</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Digital Menu</h1>
          <p className="text-gray-500 mt-1">Sign in to your account</p>
          {pendingPlan && (
            <div className="mt-3 inline-flex items-center gap-2 bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-full">
              📋 Selected: <span className="capitalize">{pendingPlan}</span>{" "}
              Plan · {pendingCycle}
            </div>
          )}
        </div>

        <div className="card shadow-md">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="input-field pr-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="w-4 h-4" />
                  ) : (
                    <EyeIcon className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-center"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Don't have an account?{" "}
            <Link
              to="/register"
              state={
                pendingPlan
                  ? { plan: pendingPlan, cycle: pendingCycle }
                  : undefined
              }
              className="text-amber-600 font-semibold hover:underline"
            >
              Register here
            </Link>
          </p>
        </div>

        {/* Demo credentials */}
        {/* <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100 text-xs text-blue-700">
          <p className="font-semibold mb-1">Demo Credentials:</p>
          <p>Superadmin: digitalmenuadmin@gmil.com / Admin@123</p>
          <p>Admin: abeberestaurant@gmail.com / User@123</p>
        </div> */}
      </div>
    </div>
  );
}
