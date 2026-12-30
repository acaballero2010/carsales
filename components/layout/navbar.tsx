"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  Heart,
  Search,
  PlusCircle,
  User,
  Car,
  LayoutDashboard,
  LogOut,
  LogIn,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout, savedIds, listings, submitVerification } = useMarketplace();
  const [accountOpen, setAccountOpen] = useState(false);
  const [kycMode, setKycMode] = useState(false);
  const [idType, setIdType] = useState("LTO Driver's License");
  const [idNumber, setIdNumber] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("Las Piñas, Metro Manila");
  const [submittingKyc, setSubmittingKyc] = useState(false);

  const pendingCount = listings.filter((l) => l.status === "pending").length;
  const myListingsCount = user
    ? listings.filter(
        (l) => l.ownerEmail.toLowerCase() === user.email.toLowerCase()
      ).length
    : 0;

  const navLinks = [
    { href: "/cars", label: "Browse Cars" },
    { href: "/sell", label: "Sell Your Car" },
    { href: "/my-listings", label: "My Listings" },
    { href: "/admin", label: "Admin" },
  ];

  const initials = user
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                AutoTrust PH
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                150-Pt Verified
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <span>{link.label}</span>
                  {link.href === "/admin" && pendingCount > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Link
              href="/cars"
              aria-label="Search inventory"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden"
            >
              <Search className="h-5 w-5" />
            </Link>

            <Link
              href="/saved"
              className={cn(
                "relative hidden sm:inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                pathname === "/saved"
                  ? "bg-rose-50 text-rose-600"
                  : "text-slate-700 hover:bg-slate-100"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4",
                  savedIds.length > 0 && "fill-rose-500 text-rose-500"
                )}
              />
              <span>Saved</span>
              {savedIds.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-[11px] font-bold text-white tabular-nums">
                  {savedIds.length}
                </span>
              )}
            </Link>

            <Button asChild size="sm" className="hidden lg:inline-flex">
              <Link href="/sell">
                <PlusCircle className="h-4 w-4" />
                List a Car
              </Link>
            </Button>

            {user ? (
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                aria-label="Open account menu"
                className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 pl-1.5 pr-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                  {initials}
                </span>
                <span className="hidden sm:inline max-w-24 truncate">
                  {user.name.split(" ")[0]}
                </span>
              </button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href="/login">
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <Dialog
        open={accountOpen}
        onOpenChange={(open) => {
          setAccountOpen(open);
          if (!open) setKycMode(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {kycMode ? "Verify Your Account (KYC)" : "Your AutoTrust PH Account"}
            </DialogTitle>
            <DialogDescription>
              {kycMode
                ? "Submit 1 Philippine Government ID and your mobile number to earn a Verified Buyer & Seller badge."
                : "Manage your listings, saved vehicles, and account verification status."}
            </DialogDescription>
          </DialogHeader>
          {user && !kycMode && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email} • {user.location}
                    </p>
                  </div>
                </div>
                {user.role === "admin" ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin
                  </span>
                ) : user.verificationStatus === "verified" ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified
                  </span>
                ) : user.verificationStatus === "pending" ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                    <Clock className="h-3.5 w-3.5" />
                    Pending KYC
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Unverified
                  </span>
                )}
              </div>

              {user.role !== "admin" && user.verificationStatus === "unverified" && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Verify your identity
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Unlock the Verified Seller badge and faster listing approvals.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setMobile(user.phone || "");
                      setCity(user.location || "Las Piñas, Metro Manila");
                      setKycMode(true);
                    }}
                  >
                    Verify Now
                  </Button>
                </div>
              )}

              {user.role !== "admin" && user.verificationStatus === "pending" && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Your KYC submission ({user.kyc?.idType} ••••{user.kyc?.idLast4}) is under Admin review.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/my-listings"
                  onClick={() => setAccountOpen(false)}
                  className="flex flex-col rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <Car className="h-4 w-4 text-slate-700" />
                  <span className="mt-2 text-lg font-bold text-slate-900 tabular-nums">
                    {myListingsCount}
                  </span>
                  <span className="text-xs text-slate-500">My Listings</span>
                </Link>
                <Link
                  href="/saved"
                  onClick={() => setAccountOpen(false)}
                  className="flex flex-col rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <Heart className="h-4 w-4 text-rose-500" />
                  <span className="mt-2 text-lg font-bold text-slate-900 tabular-nums">
                    {savedIds.length}
                  </span>
                  <span className="text-xs text-slate-500">Saved Vehicles</span>
                </Link>
              </div>

              {user.role === "admin" && (
                <Button
                  asChild
                  variant="secondary"
                  className="w-full"
                  onClick={() => setAccountOpen(false)}
                >
                  <Link href="/admin">
                    <LayoutDashboard className="h-4 w-4" />
                    Open Admin Portal ({pendingCount} Pending)
                  </Link>
                </Button>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    logout();
                    setAccountOpen(false);
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
                <Button asChild size="sm" onClick={() => setAccountOpen(false)}>
                  <Link href="/my-listings">
                    <User className="h-4 w-4" />
                    Manage Listings
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {user && kycMode && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmittingKyc(true);
                await submitVerification({
                  idType,
                  idNumber,
                  mobile,
                  location: city,
                });
                setSubmittingKyc(false);
                setKycMode(false);
              }}
              className="space-y-4 pt-2"
            >
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Philippine Government ID Type
                </label>
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900"
                >
                  <option value="LTO Driver's License">LTO Driver&apos;s License</option>
                  <option value="PhilSys National ID">PhilSys National ID</option>
                  <option value="Philippine Passport">Philippine Passport</option>
                  <option value="UMID / SSS ID">UMID / SSS ID</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  ID Number (Only last 4 digits stored)
                </label>
                <Input
                  required
                  minLength={4}
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="e.g. N01-18-048291"
                  className="mt-1.5 font-mono"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    PH Mobile Number
                  </label>
                  <Input
                    required
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+63 917 555 0199"
                    className="mt-1.5 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    City / Province
                  </label>
                  <Input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Las Piñas, Metro Manila"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setKycMode(false)}
                >
                  Back
                </Button>
                <Button type="submit" disabled={submittingKyc}>
                  {submittingKyc ? "Submitting..." : "Submit for Verification"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
