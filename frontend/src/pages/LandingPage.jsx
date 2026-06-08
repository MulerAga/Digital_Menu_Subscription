import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import {
  BoltIcon,
  DevicePhoneMobileIcon,
  ArrowTrendingUpIcon,
  CheckCircleIcon,
  CheckIcon,
  StarIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import toast from "react-hot-toast";

const planColors = {
  basic: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    btn: "bg-blue-600 hover:bg-blue-700",
    badge: "bg-blue-100 text-blue-700",
  },
  advanced: {
    bg: "bg-amber-50",
    border: "border-amber-300",
    btn: "bg-amber-500 hover:bg-amber-600",
    badge: "bg-amber-100 text-amber-700",
  },
  premium: {
    bg: "bg-purple-50",
    border: "border-purple-300",
    btn: "bg-purple-600 hover:bg-purple-700",
    badge: "bg-purple-100 text-purple-700",
  },
};

const pricingPlans = [
  {
    key: "basic",
    icon: "🌱",
    name: "Basic Plan",
    quarterly: 300,
    yearly: 1000,
    branchLabel: "No Branch",
    features: [
      "No Additional Branch",
      "Digital Menu",
      "QR Code",
      "Basic Analytics",
    ],
  },
  {
    key: "advanced",
    icon: "🚀",
    name: "Advanced Plan",
    quarterly: 500,
    yearly: 1700,
    branchLabel: "Up to 4 Branches",
    features: [
      "Up to 4 Additional Branches",
      "Digital Menu",
      "QR Code",
      "Advanced Analytics",
      "Custom Branding",
    ],
    popular: true,
  },
  {
    key: "premium",
    icon: "👑",
    name: "Premium Plan",
    quarterly: 1600,
    yearly: 4450,
    branchLabel: "∞ Unlimited Branches",
    features: [
      "Unlimited Branches",
      "Digital Menu",
      "QR Code",
      "Full Analytics",
      "Custom Branding",
      "Priority Support",
      "API Access",
    ],
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pricingCycle, setPricingCycle] = useState("quarterly");
  const [showPricingHeader, setShowPricingHeader] = useState(true);
  const [subscribing, setSubscribing] = useState(null);

  const handleSubscribe = async (planKey) => {
    if (!user) {
      navigate("/register", { state: { plan: planKey, cycle: pricingCycle } });
      return;
    }
    setSubscribing(planKey);
    try {
      const { data } = await api.post("/subscriptions", {
        plan_name: planKey,
        billing_cycle: pricingCycle,
      });
      toast.success("Subscription created! Please complete payment.");
      navigate(`/app/payment/${data.data.id}`);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to create subscription.",
      );
      if (err.response?.status === 409) {
        navigate("/app/dashboard");
      }
    } finally {
      setSubscribing(null);
    }
  };

  const features = [
    {
      icon: BoltIcon,
      title: "Always Live & Fast",
      desc: "Your menu is updated instantly — no delays, no printing, no hassle.",
    },
    {
      icon: DevicePhoneMobileIcon,
      title: "Manage From Anywhere",
      desc: "Update prices, add items, and manage your menu from any device, anytime.",
    },
    {
      icon: ArrowTrendingUpIcon,
      title: "Boost Your Sales",
      desc: "A beautiful digital menu attracts more customers and keeps them coming back.",
    },
  ];

  const benefits = [
    "No more outdated paper menus",
    "Instant price and item updates",
    "Beautiful food showcase",
    "Smooth customer experience",
    "Manage multiple branches",
    "Always accessible via QR code",
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* ── Navbar ─────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2"
            onClick={() => setShowPricingHeader(true)}
          >
            <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center shadow">
              <span className="text-white font-extrabold text-base">DM</span>
            </div>
            <span className="font-bold text-gray-900 text-lg">
              Digital Menu
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-8">
            <a
              href="#home"
              onClick={() => setShowPricingHeader(true)}
              className="text-sm font-medium text-gray-600 hover:text-amber-600 transition-colors"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={() => setShowPricingHeader(true)}
              className="text-sm font-medium text-gray-600 hover:text-amber-600 transition-colors"
            >
              Features
            </a>
            <a
              href="#pricing"
              className="text-sm font-medium text-gray-600 hover:text-amber-600 transition-colors"
              onClick={() => setShowPricingHeader(true)}
            >
              Pricing
            </a>
          </div>

          {/* Desktop CTA buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              onClick={() => setShowPricingHeader(true)}
              className="text-sm font-semibold text-gray-700 hover:text-amber-600 px-4 py-2 rounded-lg hover:bg-amber-50 transition-colors"
            >
              Sign In
            </Link>
            <a
              href="#pricing"
              onClick={() => setShowPricingHeader(false)}
              className="text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white px-5 py-2 rounded-lg transition-colors shadow-sm"
            >
              Subscribe Now
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-gray-500 hover:text-gray-700"
          >
            {menuOpen ? (
              <XMarkIcon className="w-6 h-6" />
            ) : (
              <Bars3Icon className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-6 py-4 space-y-3">
            <a
              href="#home"
              onClick={() => {
                setMenuOpen(false);
                setShowPricingHeader(true);
              }}
              className="block text-sm font-medium text-gray-700 hover:text-amber-600 py-2"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={() => {
                setMenuOpen(false);
                setShowPricingHeader(true);
              }}
              className="block text-sm font-medium text-gray-700 hover:text-amber-600 py-2"
            >
              Features
            </a>
            <a
              href="#pricing"
              onClick={() => {
                setMenuOpen(false);
                setShowPricingHeader(true);
              }}
              className="block text-sm font-medium text-gray-700 hover:text-amber-600 py-2"
            >
              Pricing
            </a>
            <div className="pt-2 flex flex-col gap-2 border-t border-gray-100">
              <Link
                to="/login"
                onClick={() => {
                  setMenuOpen(false);
                  setShowPricingHeader(true);
                }}
                className="text-center text-sm font-semibold text-gray-700 border border-gray-300 px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Sign In
              </Link>
              <a
                href="#pricing"
                onClick={() => {
                  setMenuOpen(false);
                  setShowPricingHeader(false);
                }}
                className="text-center text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white px-4 py-2.5 rounded-lg transition-colors"
              >
                Subscribe Now
              </a>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero Section ───────────────────────────────────────── */}
      <section
        id="home"
        className="flex-1 bg-gradient-to-br from-amber-50 via-orange-50 to-white"
      >
        <div className="max-w-6xl mx-auto px-6 py-20 md:py-28 flex flex-col md:flex-row items-center gap-12">
          {/* Text */}
          <div className="flex-1 text-center md:text-left">
            <span className="inline-block bg-amber-100 text-amber-700 text-xs font-bold px-3 py-1.5 rounded-full mb-5 tracking-wide uppercase">
              🍽️ For Restaurants &amp; Hotels
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-6">
              Upgrade Your{" "}
              <span className="text-amber-500">Restaurant / Hotel</span> with a
              Powerful Digital Menu
            </h1>
            <p className="text-lg text-gray-600 leading-relaxed mb-8 max-w-xl mx-auto md:mx-0">
              Attract more customers, simplify ordering, and boost your sales.
              No more outdated paper menus or confusing updates — your menu is
              always <strong>live, fast, and easy to manage</strong> from
              anywhere.
            </p>
            <p className="text-base text-gray-500 leading-relaxed mb-10 max-w-xl mx-auto md:mx-0">
              With just a subscription, you get a modern system that lets you
              showcase your food beautifully, update prices instantly, and give
              your customers a smooth digital experience that keeps them coming
              back. Step into the future of hospitality today and let your menu
              work simple.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <Link
                to="/register"
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-8 py-3.5 rounded-xl text-base transition-colors shadow-md"
              >
                Get Started — Subscribe Now
              </Link>
              <Link
                to="/login"
                className="bg-white hover:bg-gray-50 text-gray-800 font-semibold px-8 py-3.5 rounded-xl text-base border border-gray-200 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>

          {/* Illustration card */}
          <div className="flex-1 flex justify-center">
            <div className="relative w-72 md:w-80">
              <div className="bg-white rounded-3xl shadow-2xl p-6 border border-gray-100">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center">
                    <span className="text-white font-extrabold">DM</span>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">
                      Abebe Restaurant
                    </p>
                    <p className="text-xs text-green-600 font-medium">
                      ● Live Menu
                    </p>
                  </div>
                </div>
                {[
                  { name: "Tibs Special", price: "180 ETB", tag: "🔥 Popular" },
                  { name: "Injera Combo", price: "120 ETB", tag: "⭐ New" },
                  { name: "Kitfo", price: "220 ETB", tag: "" },
                  { name: "Shiro Wot", price: "90 ETB", tag: "" },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {item.name}
                      </p>
                      {item.tag && (
                        <span className="text-xs text-amber-600">
                          {item.tag}
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-gray-900">
                      {item.price}
                    </span>
                  </div>
                ))}
                <div className="mt-4 bg-amber-50 rounded-xl p-3 text-center">
                  <p className="text-xs text-amber-700 font-semibold">
                    📱 Scan QR to view full menu
                  </p>
                </div>
              </div>
              {/* Floating badge */}
              <div className="absolute -top-4 -right-4 bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                Updated instantly ✓
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Section ───────────────────────────────────── */}
      <section id="features" className="bg-white py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-3">
              Why Choose Digital Menu?
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Everything you need to modernize your restaurant or hotel
              experience.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="text-center p-6 rounded-2xl bg-amber-50 border border-amber-100"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-500 rounded-2xl mb-4 shadow">
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="font-bold text-gray-900 text-lg mb-2">
                  {title}
                </h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* Benefits list */}
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-3xl p-8 md:p-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 mb-4">
                <h3 className="text-2xl font-extrabold text-white mb-1">
                  Everything included in your subscription
                </h3>
                <p className="text-amber-100 text-sm">
                  One plan, all the tools you need.
                </p>
              </div>
              {benefits.map((b) => (
                <div key={b} className="flex items-center gap-3">
                  <CheckCircleIcon className="w-5 h-5 text-white flex-shrink-0" />
                  <span className="text-white font-medium text-sm">{b}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing Section ────────────────────────────────────── */}
      <section id="pricing" className="bg-gray-50 py-20">
        <div className="max-w-6xl mx-auto px-6">
          {showPricingHeader && (
            <div className="text-center mb-10">
              <h2 className="text-3xl font-extrabold text-gray-900 mb-3">
                Simple, Transparent Pricing
              </h2>
              <p className="text-gray-500 max-w-lg mx-auto">
                Choose the plan that fits your business. Pay quarterly or yearly
                — no hidden fees.
              </p>
            </div>
          )}

          {/* Billing cycle toggle */}
          <div className="flex items-center justify-center mb-8">
            <div className="bg-[#9333EA] rounded-xl p-2 flex gap-4">
              {["quarterly", "yearly"].map((cycle) => (
                <button
                  key={cycle}
                  onClick={() => setPricingCycle(cycle)}
                  className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all capitalize ${
                    pricingCycle === cycle
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-white hover:text-gray-200"
                  }`}
                >
                  {cycle === "quarterly" ? "Quarterly" : "Yearly"}
                </button>
              ))}
            </div>
          </div>

          {/* Plan cards — same layout as Subscription Plans page */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {pricingPlans.map((plan) => {
              const colors = planColors[plan.key];
              const price =
                pricingCycle === "quarterly" ? plan.quarterly : plan.yearly;
              const savings = plan.quarterly * 4 - plan.yearly;

              return (
                <div
                  key={plan.key}
                  className={`relative rounded-2xl border-2 p-6 flex flex-col ${colors.bg} ${colors.border} ${
                    plan.popular ? "shadow-lg scale-105" : "shadow-sm"
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                        <StarIcon className="w-3 h-3" /> Most Popular
                      </span>
                    </div>
                  )}

                  <div className="mb-4">
                    <span className="text-3xl">{plan.icon}</span>
                    <h3 className="text-xl font-bold text-gray-900 mt-2">
                      {plan.name}
                    </h3>
                    <div className="mt-3">
                      <span className="text-4xl font-extrabold text-gray-900">
                        {price}
                      </span>
                      <span className="text-gray-500 ml-1">ETB</span>
                      <span className="text-gray-400 text-sm ml-1">
                        / {pricingCycle === "quarterly" ? "3 months" : "year"}
                      </span>
                    </div>
                    {pricingCycle === "yearly" && (
                      <p className="text-xs text-green-600 font-medium mt-1">
                        Save {savings} ETB vs quarterly
                      </p>
                    )}
                  </div>

                  {/* Branch badge */}
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold mb-4 ${colors.badge}`}
                  >
                    {plan.branchLabel}
                  </div>

                  {/* Features list */}
                  <ul className="space-y-2.5 flex-1 mb-6">
                    {plan.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-center gap-2 text-sm text-gray-700"
                      >
                        <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleSubscribe(plan.key)}
                    disabled={subscribing === plan.key}
                    className={`w-full py-3 rounded-xl text-white font-semibold text-center text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${colors.btn}`}
                  >
                    {subscribing === plan.key
                      ? "Processing..."
                      : "Subscribe Now"}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="text-sm text-gray-400 text-center">
            Payments via <strong>Bank Transfer (CBE)</strong> or{" "}
            <strong>Telebirr</strong>. Manually verified by our team.
          </p>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-amber-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">DM</span>
            </div>
            <span className="text-white font-semibold text-sm">
              Digital Menu
            </span>
          </div>
          <p className="text-xs text-center">
            © {new Date().getFullYear()} Digital Menu PLC. All rights reserved.
          </p>
          <div className="flex gap-5 text-xs">
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-white transition-colors">
              Subscribe
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
