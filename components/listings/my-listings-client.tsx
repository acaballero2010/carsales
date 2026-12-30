"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  PlusCircle,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
  Tag,
  ExternalLink,
  LogIn,
  CarFront,
  RotateCcw,
  Eye,
  Heart,
  MessageSquare,
} from "lucide-react";
import { ListingStatus } from "@/lib/mock-data";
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

const STATUS_BADGE: Record<
  ListingStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  published: {
    label: "Published",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  pending: {
    label: "Pending Review",
    className: "bg-slate-100 text-slate-700 border-slate-200",
    icon: Clock,
  },
  sold: {
    label: "Sold",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Tag,
  },
  rejected: {
    label: "Needs Changes",
    className: "bg-red-50 text-red-700 border-red-200",
    icon: XCircle,
  },
};

export function MyListingsClient() {
  const {
    user,
    loginAsDemo,
    listings,
    getListingMetrics,
    updateListing,
    deleteListing,
    setListingStatus,
  } = useMarketplace();

  const [statusFilter, setStatusFilter] = useState<"all" | ListingStatus>("all");
  const [editing, setEditing] = useState<ManagedVehicle | null>(null);
  const [deleting, setDeleting] = useState<ManagedVehicle | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editMileage, setEditMileage] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const myListings = useMemo(() => {
    if (!user) return [];
    return listings.filter(
      (l) => l.ownerEmail.toLowerCase() === user.email.toLowerCase()
    );
  }, [listings, user]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return myListings;
    return myListings.filter((l) => l.status === statusFilter);
  }, [myListings, statusFilter]);

  const openEdit = (car: ManagedVehicle) => {
    setEditing(car);
    setEditPrice(String(car.price));
    setEditMileage(String(car.mileage));
    setEditLocation(car.location);
    setEditDesc(car.description);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateListing(editing.id, {
      price: Number(editPrice) || editing.price,
      mileage: Number(editMileage) || editing.mileage,
      location: editLocation.trim() || editing.location,
      description: editDesc.trim() || editing.description,
    });
    setEditing(null);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700">
            <CarFront className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Sign in to manage your listings
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Edit prices, update vehicle details, mark cars as sold, or track admin verification status in real time.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/login">
                <LogIn className="h-4 w-4" />
                Sign In / Register
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => loginAsDemo("user")}
            >
              Demo Seller Sign-In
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
            Seller Workspace • {user.name}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Listings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track verification status, update pricing, and manage inquiries on your vehicles.
          </p>
        </div>

        <Button asChild>
          <Link href="/sell">
            <PlusCircle className="h-4 w-4" />
            List a New Car
          </Link>
        </Button>
      </div>

      {/* Status Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {(["all", "published", "pending", "sold", "rejected"] as const).map((st) => {
          const count =
            st === "all"
              ? myListings.length
              : myListings.filter((l) => l.status === st).length;
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              <span className="capitalize">
                {st === "all" ? "All Listings" : STATUS_BADGE[st].label}
              </span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Listings List */}
      {filtered.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <CarFront className="h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No listings in this view
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            List your car in 4 quick steps to reach verified buyers across the Philippines.
          </p>
          <Button asChild className="mt-5">
            <Link href="/sell">
              <PlusCircle className="h-4 w-4" />
              Create Your First Listing
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((car) => {
            const badge = STATUS_BADGE[car.status];
            const StatusIcon = badge.icon;
            const metrics = getListingMetrics(car.id);
            return (
              <div
                key={car.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-44">
                    <Image
                      src={car.images[0]}
                      alt={`${car.year} ${car.make} ${car.model}`}
                      fill
                      sizes="180px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                          badge.className
                        )}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        {badge.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        Stock {car.stockNumber}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-slate-900">
                      {car.year} {car.make} {car.model}{" "}
                      <span className="font-medium text-slate-500">{car.trim}</span>
                    </h2>
                    <p className="mt-1 text-sm font-extrabold text-slate-900 tabular-nums">
                      {formatPrice(car.price)}{" "}
                      <span className="text-xs font-medium text-slate-500">
                        • {formatMileage(car.mileage)} • {car.location}
                      </span>
                    </p>
                    {/* Seller Performance Metrics */}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5 text-slate-400" />
                        <strong className="font-semibold text-slate-700">
                          {metrics.views}
                        </strong>{" "}
                        views
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5 text-slate-400" />
                        <strong className="font-semibold text-slate-700">
                          {metrics.saves}
                        </strong>{" "}
                        saves
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                        <strong className="font-semibold text-slate-700">
                          {metrics.inquiries}
                        </strong>{" "}
                        inquiries
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  {car.status === "published" && (
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/cars/${car.id}`}>
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </Link>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(car)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  {car.status !== "sold" ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setListingStatus(car.id, "sold")}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      Mark Sold
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setListingStatus(car.id, "published")}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Relist
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${car.make} ${car.model}`}
                    onClick={() => setDeleting(car)}
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Listing Modal */}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Listing</DialogTitle>
            <DialogDescription>
              {editing && `${editing.year} ${editing.make} ${editing.model} ${editing.trim}`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Asking Price (PHP)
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
                <label className="text-xs font-semibold text-slate-700">
                  Mileage (km)
                </label>
                <Input
                  required
                  type="number"
                  min={0}
                  value={editMileage}
                  onChange={(e) => setEditMileage(e.target.value)}
                  className="mt-1 tabular-nums"
                />
              </div>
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
            <div>
              <label className="text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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

      {/* Confirm Delete Dialog */}
      <Dialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this listing?</DialogTitle>
            <DialogDescription>
              {deleting &&
                `This will permanently remove your ${deleting.year} ${deleting.make} ${deleting.model} from AutoTrust PH.`}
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
