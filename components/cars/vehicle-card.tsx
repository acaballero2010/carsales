"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Heart,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
} from "lucide-react";
import { Vehicle } from "@/lib/mock-data";
import {
  calculateMonthlyPayment,
  cn,
  formatMileage,
  formatPrice,
  getCodingDay,
} from "@/lib/utils";
import { useMarketplace } from "@/components/providers/marketplace-provider";

interface VehicleCardProps {
  vehicle: Vehicle;
  showCompareToggle?: boolean;
  priority?: boolean;
}

export function VehicleCard({
  vehicle,
  showCompareToggle = false,
  priority = false,
}: VehicleCardProps) {
  const [activeImage, setActiveImage] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const { isSaved, toggleSave, isComparing, toggleCompare } = useMarketplace();

  const saved = isSaved(vehicle.id);
  const comparing = isComparing(vehicle.id);
  const savings = vehicle.marketAvgPrice - vehicle.price;
  const coding = getCodingDay(vehicle.vin || vehicle.stockNumber, vehicle.fuelType);
  const estMonthly = calculateMonthlyPayment(
    vehicle.price,
    Math.round(vehicle.price * 0.2),
    60,
    8.5
  ).monthlyPayment;

  const totalImages = vehicle.images.length;
  const isGreatPrice = vehicle.badges.includes("Great Price");
  const isVerified = vehicle.badges.includes("Verified");

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImage((prev) => (prev + 1) % totalImages);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImage((prev) => (prev - 1 + totalImages) % totalImages);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 36) {
      if (diff > 0) {
        setActiveImage((prev) => (prev + 1) % totalImages);
      } else {
        setActiveImage((prev) => (prev - 1 + totalImages) % totalImages);
      }
    }
    touchStartX.current = null;
  };

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5"
    >
      {/* Photo Carousel */}
      <div
        className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Link href={`/cars/${vehicle.id}`} className="block h-full w-full">
          <Image
            src={vehicle.images[activeImage]}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/35 to-transparent" />
        </Link>

        {/* Single Restraint Top-Left Label */}
        {(isGreatPrice || isVerified) && (
          <div className="pointer-events-none absolute left-3 top-3">
            {isGreatPrice ? (
              <span className="inline-flex items-center rounded-md bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-white shadow-xs">
                Great Price
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-xs">
                <ShieldCheck className="h-3 w-3 text-emerald-700" />
                Inspected
              </span>
            )}
          </div>
        )}

        {/* Favorite Heart Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSave(
              vehicle.id,
              `${vehicle.year} ${vehicle.make} ${vehicle.model}`
            );
          }}
          aria-label={saved ? "Remove from saved cars" : "Save this car"}
          aria-pressed={saved}
          className={cn(
            "absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900",
            saved
              ? "bg-rose-500 text-white"
              : "bg-black/35 text-white backdrop-blur-xs hover:bg-black/55"
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} />
        </motion.button>

        {/* Desktop Carousel Arrows */}
        {totalImages > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/90 p-1 text-slate-900 opacity-0 shadow-xs transition-opacity hover:bg-white group-hover:opacity-100 md:flex cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/90 p-1 text-slate-900 opacity-0 shadow-xs transition-opacity hover:bg-white group-hover:opacity-100 md:flex cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Carousel Dots */}
        {totalImages > 1 && (
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1">
            {vehicle.images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveImage(idx);
                }}
                aria-label={`View photo ${idx + 1} of ${totalImages}`}
                className={cn(
                  "h-1.5 rounded-full transition-all cursor-pointer",
                  idx === activeImage
                    ? "w-3.5 bg-white"
                    : "w-1.5 bg-white/50 hover:bg-white/80"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/cars/${vehicle.id}`} className="group/title block">
          {/* Title & Trim */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold tracking-tight text-slate-900 group-hover/title:underline">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </h3>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {vehicle.trim}
              </p>
            </div>
            {isVerified && (
              <span
                title="150-Point Inspected"
                className="mt-0.5 shrink-0 text-emerald-700"
              >
                <ShieldCheck className="h-4 w-4" />
              </span>
            )}
          </div>

          {/* Spec Line */}
          <p className="mt-2.5 truncate text-xs text-slate-600 tabular-nums">
            {formatMileage(vehicle.mileage)} · {vehicle.transmission} · {vehicle.fuelType}
          </p>

          {/* Price Row */}
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <p className="text-lg font-bold tracking-tight text-slate-900 tabular-nums">
              {formatPrice(vehicle.price)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Est. {formatPrice(estMonthly)}/mo
            </p>
          </div>
        </Link>

        {savings > 20000 && (
          <p className="mt-1 text-[11px] font-medium text-emerald-700 tabular-nums">
            {formatPrice(savings)} below market average
          </p>
        )}

        {/* Footer Meta */}
        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
            <span className="truncate">
              {vehicle.location}
              <span className="mx-1.5 text-slate-300">·</span>
              <span
                className={
                  coding.isExempt ? "font-medium text-emerald-700" : undefined
                }
              >
                {coding.label}
              </span>
            </span>

            {showCompareToggle ? (
              <button
                type="button"
                onClick={() => toggleCompare(vehicle.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                  comparing
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <GitCompareArrows className="h-3 w-3" />
                {comparing ? "Added" : "Compare"}
              </button>
            ) : (
              <span className="shrink-0 text-[11px] text-slate-400">
                {vehicle.listedDaysAgo === 1 ? "New" : `${vehicle.listedDaysAgo}d`}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
