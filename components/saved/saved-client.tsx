"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  GitCompareArrows,
  X,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Search,
  Bell,
  BellOff,
  Trash2,
} from "lucide-react";
import { calculateMonthlyPayment, formatMileage, formatPrice } from "@/lib/utils";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Button } from "@/components/ui/button";
import { VehicleCard } from "@/components/cars/vehicle-card";

export function SavedClient() {
  const {
    listings,
    savedIds,
    savedSearches,
    deleteSavedSearch,
    toggleSearchAlert,
    compareIds,
    toggleCompare,
    clearCompare,
  } = useMarketplace();

  const savedVehicles = useMemo(
    () =>
      savedIds
        .map((id) => listings.find((v) => v.id === id))
        .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    [savedIds, listings]
  );

  const compareVehicles = useMemo(
    () =>
      compareIds
        .map((id) => listings.find((v) => v.id === id))
        .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    [compareIds, listings]
  );

  const lowestPrice =
    compareVehicles.length > 1
      ? Math.min(...compareVehicles.map((v) => v.price))
      : null;
  const lowestMileage =
    compareVehicles.length > 1
      ? Math.min(...compareVehicles.map((v) => v.mileage))
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Saved Cars &amp; Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Save your top picks and toggle <strong className="text-slate-900">Compare</strong> on up to 3 vehicles side-by-side.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {compareVehicles.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearCompare}>
              Clear Comparison ({compareVehicles.length}/3)
            </Button>
          )}
          <Button asChild size="sm">
            <Link href="/cars">
              <Search className="h-4 w-4" />
              Browse More
            </Link>
          </Button>
        </div>
      </div>

      {/* Side-by-Side Comparison Panel */}
      <AnimatePresence>
        {compareVehicles.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            aria-label="Side-by-side vehicle comparison"
            className="mt-8 overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-md"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-blue-50/70 px-6 py-4">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Side-by-Side Comparison ({compareVehicles.length} of 3)
                </h2>
              </div>
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="w-44 bg-slate-50/80 p-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Vehicle
                    </th>
                    {compareVehicles.map((car) => (
                      <th key={car.id} className="p-4 align-top">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => toggleCompare(car.id)}
                            aria-label={`Remove ${car.make} ${car.model} from comparison`}
                            className="absolute right-1.5 top-1.5 z-10 rounded-full bg-slate-900/75 p-1 text-white hover:bg-slate-900 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <Link href={`/cars/${car.id}`} className="block group">
                            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                              <Image
                                src={car.images[0]}
                                alt={`${car.year} ${car.make} ${car.model}`}
                                fill
                                sizes="300px"
                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </div>
                            <p className="mt-2.5 text-sm font-bold text-slate-900 group-hover:text-blue-600">
                              {car.year} {car.make} {car.model}
                            </p>
                            <p className="text-xs font-normal text-slate-500">{car.trim}</p>
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">Price</td>
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4 font-extrabold tabular-nums text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          {formatPrice(car.price)}
                          {lowestPrice === car.price && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Lowest
                            </span>
                          )}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">
                      Est. Monthly
                    </td>
                    {compareVehicles.map((car) => {
                      const mo = calculateMonthlyPayment(
                        car.price,
                        Math.round(car.price * 0.2),
                        60,
                        8.5
                      ).monthlyPayment;
                      return (
                        <td key={car.id} className="p-4 font-semibold text-slate-700 tabular-nums">
                          {formatPrice(mo)}/mo
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">Mileage</td>
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4 font-medium tabular-nums text-slate-800">
                        <span className="inline-flex items-center gap-1.5">
                          {formatMileage(car.mileage)}
                          {lowestMileage === car.mileage && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Lowest
                            </span>
                          )}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">Powertrain</td>
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4 text-slate-700">
                        {car.engine} ({car.horsepower} hp)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">
                      Drivetrain &amp; Fuel
                    </td>
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4 text-slate-700">
                        {car.drivetrain} • {car.fuelType} • {car.transmission}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">
                      Inspection
                    </td>
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 tabular-nums">
                          <ShieldCheck className="h-4 w-4 text-emerald-600" />
                          {car.inspection.score}/150 Passed
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4 font-semibold text-slate-600">History</td>
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4 text-xs text-slate-700">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          {car.history.accidents} Accidents • {car.history.owners}-Owner
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/80 p-4" />
                    {compareVehicles.map((car) => (
                      <td key={car.id} className="p-4">
                        <Button asChild size="sm" className="w-full">
                          <Link href={`/cars/${car.id}`}>
                            View Details
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Saved Searches & Price-Drop Alerts */}
      {savedSearches.length > 0 && (
        <section
          aria-label="Saved searches and price-drop alerts"
          className="mt-8 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Saved Searches &amp; Price-Drop Alerts ({savedSearches.length})
              </h2>
              <p className="text-xs text-slate-500">
                Get notified when new verified cars match your saved filters or drop in price.
              </p>
            </div>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {savedSearches.map((srch) => (
              <div
                key={srch.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <Link
                    href={`/cars${srch.queryString ? `?${srch.queryString}` : ""}`}
                    className="text-sm font-semibold text-slate-900 hover:underline"
                  >
                    {srch.label}
                  </Link>
                  <p className="text-xs text-slate-400">Saved {srch.createdAt}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSearchAlert(srch.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      srch.priceAlerts
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    {srch.priceAlerts ? (
                      <>
                        <Bell className="h-3.5 w-3.5" />
                        Alerts On
                      </>
                    ) : (
                      <>
                        <BellOff className="h-3.5 w-3.5" />
                        Paused
                      </>
                    )}
                  </button>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/cars${srch.queryString ? `?${srch.queryString}` : ""}`}
                    >
                      View Matches
                    </Link>
                  </Button>
                  <button
                    type="button"
                    onClick={() => deleteSavedSearch(srch.id)}
                    aria-label={`Delete saved search ${srch.label}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Vehicles Grid or Empty State */}
      {savedVehicles.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            No saved vehicles yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500">
            Tap the heart icon on any car while browsing to save it here and compare up to 3 vehicles side-by-side.
          </p>
          <Button asChild className="mt-6">
            <Link href="/cars">
              Explore Verified Cars
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedVehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} showCompareToggle />
          ))}
        </div>
      )}
    </div>
  );
}
