"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Mail,
  Lock,
  User,
  MapPin,
  ArrowRight,
  LayoutDashboard,
  Car,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useMarketplace,
  DEMO_USERS,
} from "@/components/providers/marketplace-provider";
import { cn } from "@/lib/utils";

export function LoginClient() {
  const router = useRouter();
  const {
    user,
    authLoading,
    login,
    register,
    loginWithGoogle,
    resetPassword,
    loginAsDemo,
    logout,
  } = useMarketplace();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("Las Piñas, Metro Manila");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);

    try {
      if (mode === "login") {
        const res = await login(email, password);
        if (!res.ok) {
          setError(res.error || "Sign-in failed.");
          return;
        }
        router.push(res.role === "admin" ? "/admin" : "/my-listings");
      } else {
        const res = await register(name, email, password, location);
        if (!res.ok) {
          setError(res.error || "Registration failed.");
          return;
        }
        router.push("/my-listings");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error || "Google sign-in failed.");
        return;
      }
      router.push(res.role === "admin" ? "/admin" : "/my-listings");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    setError("");
    setInfo("");
    const res = await resetPassword(email);
    if (!res.ok) {
      setError(res.error || "Could not send reset email.");
      return;
    }
    setInfo("Password reset link sent to your email address.");
  };

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
      </div>
    );
  }

  if (user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200 text-lg font-bold text-slate-800">
            {user.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Signed in as {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.email} •{" "}
            {user.role === "admin" ? "Platform Admin" : "Seller & Buyer"}
          </p>

          <div className="mt-6 space-y-2.5">
            {user.role === "admin" && (
              <Button asChild size="lg" className="w-full">
                <Link href="/admin">
                  <LayoutDashboard className="h-4 w-4" />
                  Open Admin Dashboard
                </Link>
              </Button>
            )}
            <Button
              asChild
              size="lg"
              variant={user.role === "admin" ? "outline" : "default"}
              className="w-full"
            >
              <Link href="/my-listings">
                <Car className="h-4 w-4" />
                Manage My Listings
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full text-slate-500"
              onClick={() => logout()}
            >
              Sign Out
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-16">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === "login"
              ? "Sign in with Firebase Auth to manage listings or access admin tools."
              : "List your car, track verification status, and save favorites."}
          </p>
        </div>

        {/* Google Sign-In */}
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={submitting}
          onClick={handleGoogle}
          className="mt-6 w-full"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.76c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
            />
          </svg>
          Continue with Google
        </Button>

        <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
              setInfo("");
            }}
            className={cn(
              "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer",
              mode === "login"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
              setInfo("");
            }}
            className={cn(
              "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer",
              mode === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "register" && (
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Miguel Santos"
                  className="pl-9"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.ph"
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Password
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="pl-9"
              />
            </div>
          </div>

          {mode === "register" && (
            <div>
              <label className="text-xs font-semibold text-slate-700">
                City / Province
              </label>
              <div className="relative mt-1.5">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Las Piñas, Metro Manila"
                  className="pl-9"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {info}
            </p>
          )}

          <Button type="submit" size="lg" disabled={submitting} className="w-full">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "login" ? "Sign In" : "Create Account"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="mt-6 border-t border-slate-100 pt-6">
          <p className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Instant Demo Access
          </p>
          <div className="mt-3 grid gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                await loginAsDemo("user");
                router.push("/my-listings");
              }}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-left transition-colors hover:border-slate-400 hover:bg-slate-100/70 cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Demo Seller / Buyer ({DEMO_USERS.user.name})
                </p>
                <p className="text-[11px] text-slate-500">
                  {DEMO_USERS.user.email}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                await loginAsDemo("admin");
                router.push("/admin");
              }}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-left transition-colors hover:border-slate-400 hover:bg-slate-100/70 cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Demo Platform Admin ({DEMO_USERS.admin.name})
                </p>
                <p className="text-[11px] text-slate-500">
                  {DEMO_USERS.admin.email}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
