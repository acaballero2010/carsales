"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Tag,
  Star,
  Trash2,
  Pencil,
  ExternalLink,
  Lock,
  CarFront,
  Building2,
  Database,
  RefreshCw,
  Loader2,
  Users,
} from "lucide-react";
import { ListingStatus, SellerType } from "@/lib/mock-data";
import { cn, formatMileage, formatPrice } from "@/lib/utils";
import {
  useMarketplace,
  ManagedVehicle,
} from "@/components/providers/marketplace-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const STATUS_STYLE: Record<
  ListingStatus,
  { label: string; className: string }
> = {
  published: {
    label: "Published",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  pending: {
    label: "Pending",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  sold: {
    label: "Sold",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

export function AdminDashboardClient() {
  const {
    firestoreConnected,
    firestoreDocCount,
    syncSeedToFirestore,
    user,
    allUsers,
    reviewUserVerification,
    loginAsDemo,
    listings,
    setListingStatus,
    toggleFeatured,
    toggleVerified,
    updateListing,
    deleteListing,
  } = useMarketplace();
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<"listings" | "users">("listings");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ListingStatus>("all");
  const [sellerFilter, setSellerFilter] = useState<"all" | SellerType>("all");
  const [editing, setEditing] = useState<ManagedVehicle | null>(null);
  const [deleting, setDeleting] = useState<ManagedVehicle | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [triageTarget, setTriageTarget] = useState<ManagedVehicle | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageReport, setTriageReport] = useState<{
    trustScore: number;
    verdict: "Approve" | "Review" | "Flag";
    summary: string;
    checks: string[];
    poweredBy: string;
  } | null>(null);

  const runAiTriage = async (car: ManagedVehicle) => {
    setTriageTarget(car);
    setTriageReport(null);
    setTriageLoading(true);
    try {
      const res = await fetch("/api/ai/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: car.year,
          make: car.make,
          model: car.model,
          trim: car.trim,
          price: car.price,
          marketAvgPrice: car.marketAvgPrice,
          mileage: car.mileage,
          location: car.location,
          images: car.images,
          titleStatus: car.history.titleStatus,
          accidents: car.history.accidents,
          description: car.description,
        }),
      });
      if (res.ok) {
        setTriageReport(await res.json());
      }
    } finally {
      setTriageLoading(false);
    }
  };

  const pendingKycCount = useMemo(
    () => allUsers.filter((u) => u.verificationStatus === "pending").length,
    [allUsers]
  );

  const stats = useMemo(() => {
    const total = listings.length;
    const published = listings.filter((l) => l.status === "published").length;
    const pending = listings.filter((l) => l.status === "pending").length;
    const sold = listings.filter((l) => l.status === "sold").length;
    const dealers = listings.filter((l) => l.sellerType === "Dealer").length;
    return { total, published, pending, sold, dealers };
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((l) => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (sellerFilter !== "all" && l.sellerType !== sellerFilter) return false;
      if (q) {
        const hay = `${l.year} ${l.make} ${l.model} ${l.trim} ${l.stockNumber} ${l.location} ${l.seller.name} ${l.ownerEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, query, statusFilter, sellerFilter]);

  const openQuickEdit = (car: ManagedVehicle) => {
    setEditing(car);
    setEditPrice(String(car.price));
    setEditLocation(car.location);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateListing(editing.id, {
      price: Number(editPrice) || editing.price,
      location: editLocation.trim() || editing.location,
    });
    setEditing(null);
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Platform Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign in with a Platform Admin account to review pending submissions, approve or reject listings, manage featured inventory, and toggle 150-Pt Verified badges.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              onClick={() => loginAsDemo("admin")}
            >
              <ShieldCheck className="h-4 w-4" />
              Sign In as Demo Admin
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/login">Go to Sign In</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
            AutoTrust PH Operations
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Platform Admin — Listings Manager
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Approve new seller submissions, manage featured inventory, and maintain verification quality.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
            <Database className="h-3.5 w-3.5 text-emerald-600" />
            {firestoreConnected
              ? `Firestore Connected (${firestoreDocCount} docs)`
              : "Firestore Ready"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              await syncSeedToFirestore();
              setSyncing(false);
            }}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
            {syncing ? "Syncing..." : "Sync to Firestore"}
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/cars">
              <ExternalLink className="h-4 w-4" />
              View Marketplace
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: "Total Listings", value: stats.total, icon: CarFront },
          { label: "Published", value: stats.published, icon: CheckCircle2 },
          { label: "Pending Review", value: stats.pending, icon: Clock },
          { label: "Marked Sold", value: stats.sold, icon: Tag },
          { label: "Dealer Units", value: stats.dealers, icon: Building2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {kpi.label}
                </span>
                <Icon className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Admin Section Switcher: Vehicle Listings vs User Verification (KYC) */}
      <div className="mt-6 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("listings")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "listings"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          )}
        >
          <CarFront className="h-4 w-4" />
          Vehicle Listings ({stats.total})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "users"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          )}
        >
          <Users className="h-4 w-4" />
          User Verification (KYC)
          {pendingKycCount > 0 && (
            <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
              {pendingKycCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "users" ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="p-4">User</th>
                  <th className="p-4">Contact &amp; Location</th>
                  <th className="p-4">Submitted ID (KYC)</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="p-4 text-xs text-slate-600">
                      <p>{u.phone || "No mobile yet"}</p>
                      <p className="text-slate-400">{u.location}</p>
                    </td>
                    <td className="p-4 text-xs text-slate-600">
                      {u.kyc ? (
                        <>
                          <p className="font-semibold text-slate-800">
                            {u.kyc.idType}
                          </p>
                          <p className="font-mono text-slate-400">
                            •••• {u.kyc.idLast4} • {u.kyc.submittedAt}
                          </p>
                        </>
                      ) : (
                        <span className="text-slate-400">Not submitted</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize",
                          u.verificationStatus === "verified"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : u.verificationStatus === "pending"
                            ? "border-blue-200 bg-blue-50 text-blue-700"
                            : "border-slate-200 bg-slate-100 text-slate-600"
                        )}
                      >
                        {u.verificationStatus}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {u.verificationStatus !== "verified" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="emerald"
                            onClick={() => reviewUserVerification(u.id, "verified")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve KYC
                          </Button>
                        )}
                        {u.verificationStatus !== "unverified" && u.role !== "admin" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => reviewUserVerification(u.id, "unverified")}
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {allUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-sm text-slate-500">
                      No user profiles synced in Firestore yet. Sign in with Google or Email to see accounts appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
      {/* Search & Filters */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by model, stock #, seller, or city..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | ListingStatus)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review ({stats.pending})</option>
            <option value="published">Published ({stats.published})</option>
            <option value="sold">Sold ({stats.sold})</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Filter by seller type"
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value as "all" | SellerType)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Sellers</option>
            <option value="Dealer">Dealers</option>
            <option value="Private">Private Sellers</option>
          </select>
        </div>
      </div>

      {/* Admin Listings Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="p-4">Vehicle</th>
                <th className="p-4">Seller &amp; Location</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4">Badges</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredListings.map((car) => {
                const isVerified = car.badges.includes("Verified");
                const st = STATUS_STYLE[car.status];
                return (
                  <tr key={car.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-18 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          <Image
                            src={car.images[0]}
                            alt={`${car.year} ${car.make} ${car.model}`}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <Link
                            href={`/cars/${car.id}`}
                            className="font-bold text-slate-900 hover:text-blue-600"
                          >
                            {car.year} {car.make} {car.model}
                          </Link>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {car.trim} • {formatMileage(car.mileage)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <p className="text-xs font-semibold text-slate-800">
                        {car.seller.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {car.sellerType} • {car.location}
                      </p>
                    </td>

                    <td className="p-4 font-bold text-slate-900 tabular-nums">
                      {formatPrice(car.price)}
                    </td>

                    <td className="p-4">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                          st.className
                        )}
                      >
                        {st.label}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleVerified(car.id)}
                          title="Toggle 150-Pt Verified badge"
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                            isVerified
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                          )}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFeatured(car.id)}
                          title="Toggle Featured on Home"
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                            car.featured
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                          )}
                        >
                          <Star
                            className={cn("h-3 w-3", car.featured && "fill-current")}
                          />
                          Featured
                        </button>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => runAiTriage(car)}
                          title="Run automated pricing & quality check"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-slate-700" />
                          Risk Check
                        </Button>
                        {car.status !== "published" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="emerald"
                            onClick={() => setListingStatus(car.id, "published")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                        )}
                        {car.status === "pending" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setListingStatus(car.id, "rejected")}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit ${car.make} ${car.model}`}
                          onClick={() => openQuickEdit(car)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${car.make} ${car.model}`}
                          onClick={() => setDeleting(car)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredListings.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-sm text-slate-500">
                    No listings match the current admin filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Admin Quick Edit Modal */}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quick Edit Listing</DialogTitle>
            <DialogDescription>
              {editing && `${editing.year} ${editing.make} ${editing.model} (${editing.stockNumber})`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Listed Price (PHP)
              </label>
              <Input
                required
                type="number"
                min={50000}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="mt-1 tabular-nums font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Location</label>
              <Input
                required
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* AI Triage Moderation Modal */}
      <Dialog
        open={triageTarget !== null}
        onOpenChange={(o) => !o && setTriageTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-slate-700" />
              Automated Risk &amp; Quality Audit
            </DialogTitle>
            <DialogDescription>
              {triageTarget &&
                `${triageTarget.year} ${triageTarget.make} ${triageTarget.model} • ${formatPrice(triageTarget.price)}`}
            </DialogDescription>
          </DialogHeader>

          {triageLoading ? (
            <div className="flex flex-col items-center justify-center py-10 text-sm text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
              <p className="mt-2">Auditing pricing, mileage &amp; LTO documentation...</p>
            </div>
          ) : (
            triageReport &&
            triageTarget && (
              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Trust Score ({triageReport.poweredBy})
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-slate-900 tabular-nums">
                      {triageReport.trustScore}
                      <span className="text-sm font-medium text-slate-400">/100</span>
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-bold",
                      triageReport.verdict === "Approve"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : triageReport.verdict === "Review"
                        ? "border-slate-300 bg-white text-slate-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    )}
                  >
                    Verdict: {triageReport.verdict}
                  </span>
                </div>

                <p className="text-sm text-slate-700">{triageReport.summary}</p>

                <ul className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs text-slate-600">
                  {triageReport.checks.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setListingStatus(triageTarget.id, "rejected");
                      setTriageTarget(null);
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="emerald"
                    onClick={() => {
                      setListingStatus(triageTarget.id, "published");
                      setTriageTarget(null);
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve &amp; Publish
                  </Button>
                </div>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing permanently?</DialogTitle>
            <DialogDescription>
              {deleting &&
                `Are you sure you want to remove ${deleting.year} ${deleting.make} ${deleting.model} (${deleting.stockNumber}) from the marketplace?`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleting) deleteListing(deleting.id);
                setDeleting(null);
              }}
            >
              Delete Listing
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
