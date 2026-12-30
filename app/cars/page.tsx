import { Suspense } from "react";
import { Metadata } from "next";
import { BrowseClient } from "@/components/cars/browse-client";
import { VehicleCardSkeleton } from "@/components/cars/vehicle-card-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Browse Verified Used Cars | AutoTrust",
  description:
    "Filter 150-point inspected used SUVs, sedans, hatchbacks, pickups, and vans by price, mileage, fuel type, and location.",
};

function BrowseFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex justify-between border-b border-slate-200 pb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-11 w-44" />
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="hidden lg:col-span-3 lg:block">
          <Skeleton className="h-[520px] w-full rounded-2xl" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <VehicleCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BrowseCarsPage() {
  return (
    <Suspense fallback={<BrowseFallback />}>
      <BrowseClient />
    </Suspense>
  );
}
