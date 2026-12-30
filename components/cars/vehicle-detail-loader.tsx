"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { CarFront, Search } from "lucide-react";
import { Vehicle } from "@/lib/mock-data";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { VehicleDetailClient } from "@/components/cars/vehicle-detail-client";
import { Button } from "@/components/ui/button";

interface VehicleDetailLoaderProps {
  id: string;
  initialVehicle?: Vehicle;
  initialSimilar?: Vehicle[];
}

export function VehicleDetailLoader({
  id,
  initialVehicle,
  initialSimilar = [],
}: VehicleDetailLoaderProps) {
  const { listings, publishedListings } = useMarketplace();

  // Prefer live listing from Firestore/store so price or badge edits reflect immediately
  const vehicle = useMemo(() => {
    const live = listings.find((v) => v.id === id);
    return live || initialVehicle;
  }, [listings, id, initialVehicle]);

  const similarVehicles = useMemo(() => {
    if (!vehicle) return initialSimilar;
    const pool = publishedListings.length > 0 ? publishedListings : listings;
    return pool
      .filter((v) => v.id !== vehicle.id)
      .sort((a, b) => {
        const aScore =
          (a.bodyType === vehicle.bodyType ? 3 : 0) +
          (Math.abs(a.price - vehicle.price) < 300000 ? 2 : 0) +
          (a.make === vehicle.make ? 1 : 0);
        const bScore =
          (b.bodyType === vehicle.bodyType ? 3 : 0) +
          (Math.abs(b.price - vehicle.price) < 300000 ? 2 : 0) +
          (b.make === vehicle.make ? 1 : 0);
        return bScore - aScore;
      })
      .slice(0, 4);
  }, [vehicle, publishedListings, listings, initialSimilar]);

  if (!vehicle) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-xs">
          <CarFront className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
          Listing Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          This vehicle may have already been sold or removed by its seller.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/cars">
            <Search className="h-4 w-4" />
            Browse Available Cars
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <VehicleDetailClient vehicle={vehicle} similarVehicles={similarVehicles} />
  );
}
