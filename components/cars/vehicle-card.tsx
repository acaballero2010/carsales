"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Heart,
  MapPin,
  ShieldCheck,
  Tag,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Fuel,
  Settings2,
  GitCompareArrows,
} from "lucide-react";
import { Vehicle } from "@/lib/mock-data";
import { calculateMonthlyPayment, cn, formatMileage, formatPrice, getCodingDay } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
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
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow duration-200 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5"
    >
      {/* Image Carousel Header */}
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
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/50 to-transparent" />
        </Link>

        {/* Top Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {vehicle.badges.includes("Great Price") && (
            <Badge variant="greatPrice" className="gap-1">
              <Tag className="h-3 w-3" />
              Great Price
            </Badge>
          )}
          {vehicle.badges.includes("Verified") && (
            <Badge variant="verified" className="bg-white/95 backdrop-blur-xs">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              Verified
            </Badge>
          )}
        </div>

        {/* Favorite Heart Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSave(vehicle.id, `${vehicle.year} ${vehicle.make} ${vehicle.model}`);
          }}
          aria-label={saved ? "Remove from saved cars" : "Save this car"}
          aria-pressed={saved}
          className={cn(
            "absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
            saved
              ? "bg-rose-500 text-white hover:bg-rose-600"
              : "bg-white/90 text-slate-700 hover:bg-white hover:text-rose-500"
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
              className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/85 p-1.5 text-slate-800 opacity-0 shadow-sm backdrop-blur-xs transition-all hover:bg-white group-hover:opacity-100 md:flex cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/85 p-1.5 text-slate-800 opacity-0 shadow-sm backdrop-blur-xs transition-all hover:bg-white group-hover:opacity-100 md:flex cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Carousel Dots */}
        {totalImages > 1 && (
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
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
                    ? "w-4 bg-white"
                    : "w-1.5 bg-white/55 hover:bg-white/80"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/cars/${vehicle.id}`} className="group/title block">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
                <span>
                  {vehicle.year} • {vehicle.sellerType}
                </span>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                    coding.isExempt
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {coding.label}
                </span>
              </div>
              <h3 className="mt-0.5 text-base font-bold leading-snug text-slate-900 transition-colors group-hover/title:text-blue-600">
                {vehicle.make} {vehicle.model}
              </h3>
              <p className="text-xs text-slate-500 line-clamp-1">{vehicle.trim}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg font-bold tracking-tight text-slate-900 tabular-nums">
                {formatPrice(vehicle.price)}
              </p>
              <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                Est. {formatPrice(estMonthly)}/mo
              </p>
            </div>
          </div>
        </Link>

        {savings > 20000 && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {formatPrice(savings)} below market avg
          </p>
        )}

        {/* Key Spec Pills */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 border-y border-slate-100 py-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 truncate">
            <Gauge className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate tabular-nums">{formatMileage(vehicle.mileage)}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{vehicle.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Fuel className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{vehicle.fuelType}</span>
          </div>
        </div>

        {/* Footer Location + Optional Compare */}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{vehicle.location}</span>
          </div>

          {showCompareToggle ? (
            <button
              type="button"
              onClick={() => toggleCompare(vehicle.id)}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                comparing
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              )}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              {comparing ? "Comparing" : "Compare"}
            </button>
          ) : (
            <span className="shrink-0 font-medium text-slate-400">
              {vehicle.listedDaysAgo === 1 ? "Listed today" : `${vehicle.listedDaysAgo}d ago`}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
