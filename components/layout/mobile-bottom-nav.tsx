"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Heart,
  PlusCircle,
  MessageSquare,
  User,
  CheckCircle2,
  Car,
  LayoutDashboard,
  LogOut,
  LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, logout, savedIds } = useMarketplace();
  const [profileOpen, setProfileOpen] = useState(false);

  // Hide on vehicle detail page where fixed mobile CTA bar takes over bottom slot
  const isDetailPage = pathname.startsWith("/cars/") && pathname !== "/cars";
  if (isDetailPage) return null;

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          <Link
            href="/cars"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              pathname === "/cars" ? "text-slate-900 font-semibold" : "text-slate-500"
            )}
          >
            <Search className="h-5 w-5" />
            <span>Browse</span>
          </Link>

          <Link
            href="/saved"
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              pathname === "/saved" ? "text-slate-900 font-semibold" : "text-slate-500"
            )}
          >
            <span className="relative">
              <Heart className="h-5 w-5" />
              {savedIds.length > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular-nums">
                  {savedIds.length}
                </span>
              )}
            </span>
            <span>Saved</span>
          </Link>

          <Link
            href="/sell"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold transition-colors",
              pathname === "/sell" ? "text-slate-900" : "text-slate-700"
            )}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white shadow-xs">
              <PlusCircle className="h-5 w-5" />
            </span>
            <span className="-mt-0.5">Sell</span>
          </Link>

          <Link
            href="/messages"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              pathname === "/messages" ? "text-slate-900 font-semibold" : "text-slate-500"
            )}
          >
            <span className="relative">
              <MessageSquare className="h-5 w-5" />
              <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            <span>Messages</span>
          </Link>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium cursor-pointer",
              pathname === "/my-listings" || pathname === "/admin" || pathname === "/login"
                ? "text-slate-900 font-semibold"
                : "text-slate-500"
            )}
          >
            <User className="h-5 w-5" />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      {/* Profile Modal */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{user ? user.name : "Account & Listings"}</DialogTitle>
            <DialogDescription>
              {user
                ? `${user.email} • ${user.location}`
                : "Sign in to manage your car listings or access the admin portal."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-1">
            {user ? (
              <>
                <div
                  className={cn(
                    "flex items-center justify-between rounded-xl p-3.5 text-sm font-semibold",
                    user.role === "admin"
                      ? "bg-slate-900 text-white"
                      : user.verificationStatus === "verified"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-slate-100 text-slate-700"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={cn(
                        "h-4 w-4",
                        user.verificationStatus === "verified"
                          ? "text-emerald-600"
                          : "text-slate-500"
                      )}
                    />
                    {user.role === "admin"
                      ? "Platform Administrator"
                      : user.verificationStatus === "verified"
                      ? "Verified Account"
                      : user.verificationStatus === "pending"
                      ? "KYC Pending Review"
                      : "Unverified Account"}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Link href="/my-listings">
                      <Car className="h-4 w-4" />
                      My Listings
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Link href="/admin">
                      <LayoutDashboard className="h-4 w-4" />
                      Admin
                    </Link>
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-slate-600"
                  onClick={() => {
                    logout();
                    setProfileOpen(false);
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <div className="space-y-2.5">
                <Button asChild className="w-full" onClick={() => setProfileOpen(false)}>
                  <Link href="/login">
                    <LogIn className="h-4 w-4" />
                    Sign In / Create Account
                  </Link>
                </Button>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Link href="/my-listings">My Listings</Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Link href="/admin">Admin Portal</Link>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
