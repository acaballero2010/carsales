"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  Share2,
  ShieldCheck,
  Tag,
  MapPin,
  Gauge,
  Fuel,
  Settings2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Calendar,
  MessageSquare,
  Banknote,
  Star,
  Clock,
  Phone,
  FileCheck2,
  Calculator,
  Rotate3D,
  ArrowLeftRight,
  Printer,
  TrendingDown,
} from "lucide-react";
import { Vehicle } from "@/lib/mock-data";
import { calculateMonthlyPayment, cn, formatMileage, formatPrice, getCodingDay } from "@/lib/utils";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { db, auth } from "@/lib/firebase";
import { addDoc, collection } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { VehicleCard } from "@/components/cars/vehicle-card";

interface VehicleDetailClientProps {
  vehicle: Vehicle;
  similarVehicles: Vehicle[];
}

type ActionModalType = "test-drive" | "message" | "offer" | null;

export function VehicleDetailClient({
  vehicle,
  similarVehicles,
}: VehicleDetailClientProps) {
  const { isSaved, toggleSave, showToast, recordVehicleView, recordInquiryMetric } =
    useMarketplace();
  const saved = isSaved(vehicle.id);

  useEffect(() => {
    recordVehicleView(vehicle.id);
  }, [vehicle.id, recordVehicleView]);

  // Gallery, 360° Walkaround & Lightbox state
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [hotspotsOpen, setHotspotsOpen] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<number | null>(1);
  const touchStartX = useRef<number | null>(null);

  // Financing calculator state (PH standard 20% DP, 8.5% APR + Trade-In)
  const [downPayment, setDownPayment] = useState(Math.round(vehicle.price * 0.2));
  const [tradeInValue, setTradeInValue] = useState(0);
  const [loanTerm, setLoanTerm] = useState(60);
  const [interestRate, setInterestRate] = useState(8.5);
  const [dailyKm, setDailyKm] = useState(35);

  const INSPECTION_HOTSPOTS = [
    {
      id: 1,
      x: 24,
      y: 62,
      title: "Front Bumper & Paint Depth",
      note: "Factory paint thickness verified (115–125 μm). Light normal-wear stone chip on lower lip noted during inspection.",
      status: "Passed · Minor Wear",
    },
    {
      id: 2,
      x: 42,
      y: 44,
      title: "Engine Bay & OBD-II Scan",
      note: "Zero fault codes, clean oil & coolant levels, smooth cold start and idle stability verified.",
      status: "Passed · 38/38",
    },
    {
      id: 3,
      x: 72,
      y: 68,
      title: "Tires, Alloys & Brake Pads",
      note: "Matched set with ~75% tread remaining; front & rear brake pads above 70% life.",
      status: "Passed · 32/32",
    },
    {
      id: 4,
      x: 56,
      y: 36,
      title: "Cabin, Aircon & Flood Check",
      note: "Dry carpet padding, clean seat rails, non-smoker upholstery, and ice-cold dual-zone aircon.",
      status: "Passed · Flood-Free",
    },
  ];

  // Action modal state
  const [activeModal, setActiveModal] = useState<ActionModalType>(null);
  const [offerAmount, setOfferAmount] = useState(String(vehicle.price - 30000));
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [preferredDate, setPreferredDate] = useState("2026-12-31");
  const [messageText, setMessageText] = useState(
    `Hi, is the ${vehicle.year} ${vehicle.make} ${vehicle.model} still available?`
  );

  const effectiveDown = Math.min(vehicle.price, downPayment + tradeInValue);

  const payment = useMemo(
    () =>
      calculateMonthlyPayment(vehicle.price, effectiveDown, loanTerm, interestRate),
    [vehicle.price, effectiveDown, loanTerm, interestRate]
  );

  // PH Bank Cash-Out & AI TCO / Offer Coach metrics
  const phOwnership = useMemo(() => {
    const chattelFee = Math.round((payment.loanAmount * 0.025) / 100) * 100;
    const annualInsurance = Math.round((vehicle.price * 0.022) / 100) * 100;
    const ltoTransfer = 6500;
    const netDownCash = Math.max(0, downPayment - tradeInValue);
    const totalCashOut = netDownCash + chattelFee + annualInsurance + ltoTransfer;

    const kmLMatch = vehicle.fuelEconomy.match(/(\d+(?:\.\d+)?)\s*km\/L/i);
    const kmPerLiter = kmLMatch ? parseFloat(kmLMatch[1]) : 12;
    const pumpPrice = vehicle.fuelType === "Diesel" ? 58 : 64;
    const monthlyFuel = Math.round(((dailyKm * 26) / kmPerLiter) * pumpPrice);
    const monthlyUpkeepReserve = Math.round((annualInsurance + 14000) / 12);
    const trueMonthlyCost =
      payment.monthlyPayment + monthlyFuel + monthlyUpkeepReserve;

    const belowMarketPct =
      vehicle.marketAvgPrice > 0
        ? (vehicle.marketAvgPrice - vehicle.price) / vehicle.marketAvgPrice
        : 0;
    const suggestedDiscount = belowMarketPct >= 0.05 ? 0.025 : 0.045;
    const suggestedOffer =
      Math.round((vehicle.price * (1 - suggestedDiscount)) / 5000) * 5000;
    const offerRangeLow = suggestedOffer - 15000;

    return {
      chattelFee,
      annualInsurance,
      ltoTransfer,
      totalCashOut,
      kmPerLiter,
      pumpPrice,
      monthlyFuel,
      monthlyUpkeepReserve,
      trueMonthlyCost,
      suggestedOffer,
      offerRangeLow,
      belowMarketPct,
    };
  }, [vehicle, downPayment, tradeInValue, payment, dailyKm]);

  const savings = vehicle.marketAvgPrice - vehicle.price;
  const coding = getCodingDay(vehicle.vin || vehicle.stockNumber, vehicle.fuelType);
  const phoneDigits = vehicle.seller.phone.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    `Hi, I'm interested in the ${vehicle.year} ${vehicle.make} ${vehicle.model} (${formatPrice(vehicle.price)}) listed on AutoTrust PH.`
  )}`;
  const viberUrl = `viber://chat?number=%2B${phoneDigits}`;
  const totalImages = vehicle.images.length;

  const goNext = () => setActiveIndex((prev) => (prev + 1) % totalImages);
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + totalImages) % totalImages);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Listing link copied to clipboard", "info");
      }
    } catch {
      // User dismissed share
    }
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const type = activeModal;

    if (db && type) {
      addDoc(collection(db, "inquiries"), {
        type,
        vehicleId: vehicle.id,
        vehicleTitle: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`,
        vehiclePrice: vehicle.price,
        sellerName: vehicle.seller.name,
        buyerUid: auth?.currentUser?.uid || null,
        buyerName: buyerName.trim(),
        buyerEmail: buyerEmail.trim().toLowerCase(),
        preferredDate: type === "test-drive" ? preferredDate : null,
        offerAmount: type === "offer" ? Number(offerAmount) || vehicle.price : null,
        message: type === "message" ? messageText.trim() : null,
        createdAt: new Date().toISOString(),
      }).catch(() => {
        // Non-blocking fallback if offline
      });
    }

    if (type) {
      recordInquiryMetric(vehicle.id);
    }

    if (type === "test-drive") {
      showToast(`Test drive requested for ${preferredDate}! Seller will confirm shortly.`);
    } else if (type === "message") {
      showToast(`Message sent to ${vehicle.seller.name}!`);
    } else if (type === "offer") {
      showToast(`Offer of ${formatPrice(Number(offerAmount) || vehicle.price)} submitted!`);
    }
    setActiveModal(null);
  };

  return (
    <div className="pb-28 md:pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Inventory
          </Link>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              aria-label="Print or save PDF spec sheet"
            >
              <Printer className="h-4 w-4" />
              <span className="hidden sm:inline">Print / PDF</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              aria-label="Share vehicle"
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">Share</span>
            </Button>
            <Button
              type="button"
              variant={saved ? "default" : "outline"}
              size="sm"
              onClick={() =>
                toggleSave(vehicle.id, `${vehicle.year} ${vehicle.make} ${vehicle.model}`)
              }
              className={saved ? "bg-rose-500 hover:bg-rose-600 border-rose-500" : ""}
            >
              <Heart className={cn("h-4 w-4", saved && "fill-current")} />
              <span>{saved ? "Saved" : "Save"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN (Gallery + Tabs + Calculator) */}
          <div className="space-y-8 lg:col-span-8">
            {/* Interactive Image Gallery */}
            <section aria-label="Vehicle photo gallery" className="space-y-3">
              <div
                className="group relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-xs"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <Image
                  src={vehicle.images[activeIndex]}
                  alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} photo ${activeIndex + 1}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover cursor-zoom-in"
                  onClick={() => setLightboxOpen(true)}
                />

                {/* Top Left Badges */}
                <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2">
                  {vehicle.badges.includes("Great Price") && (
                    <Badge variant="greatPrice" className="px-3 py-1">
                      <Tag className="h-3.5 w-3.5" />
                      Great Price
                    </Badge>
                  )}
                  <Badge variant="verified" className="bg-white/95 px-3 py-1 backdrop-blur-xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    150-Pt Verified
                  </Badge>
                </div>

                {/* Top Right Controls: 360° Hotspots + Expand Lightbox */}
                <div className="absolute right-4 top-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHotspotsOpen((prev) => !prev)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-sm transition-colors cursor-pointer",
                      hotspotsOpen
                        ? "bg-white text-slate-900 shadow-sm"
                        : "bg-slate-900/75 text-white hover:bg-slate-900"
                    )}
                  >
                    <Rotate3D className="h-3.5 w-3.5" />
                    <span>{hotspotsOpen ? "Hide Hotspots" : "360° & Hotspots"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Open fullscreen photo gallery"
                    className="flex items-center gap-1.5 rounded-full bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-slate-900 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      {activeIndex + 1} / {totalImages}
                    </span>
                  </button>
                </div>

                {/* Clickable Inspection Hotspots Overlay */}
                {hotspotsOpen &&
                  INSPECTION_HOTSPOTS.map((spot) => {
                    const isSelected = activeHotspot === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveHotspot(spot.id);
                        }}
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                        aria-label={`Inspect ${spot.title}`}
                        className={cn(
                          "absolute z-10 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-bold shadow-md transition-transform cursor-pointer",
                          isSelected
                            ? "scale-110 border-white bg-slate-900 text-white"
                            : "border-white bg-emerald-600/95 text-white hover:scale-110"
                        )}
                      >
                        {spot.id}
                      </button>
                    );
                  })}

                {/* Prev / Next Arrows */}
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md backdrop-blur-xs transition-transform hover:scale-105 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md backdrop-blur-xs transition-transform hover:scale-105 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Interactive 360° Angle Scrubber & Selected Hotspot Note */}
              {hotspotsOpen && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <Rotate3D className="h-4 w-4 text-slate-500" />
                      360° Walkaround Angle ({Math.round(((activeIndex + 1) / totalImages) * 360)}°)
                    </span>
                    <div className="w-40">
                      <Slider
                        value={[activeIndex]}
                        min={0}
                        max={Math.max(0, totalImages - 1)}
                        step={1}
                        onValueChange={([v]) => setActiveIndex(v)}
                        aria-label="Scrub 360 walkaround angle"
                      />
                    </div>
                  </div>
                  {activeHotspot && (() => {
                    const spot = INSPECTION_HOTSPOTS.find((s) => s.id === activeHotspot);
                    if (!spot) return null;
                    return (
                      <div className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Pin #{spot.id} — {spot.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">{spot.note}</p>
                        </div>
                        <span className="shrink-0 self-start rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200 sm:self-center">
                          {spot.status}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Thumbnail Strip */}
              <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                {vehicle.images.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select photo ${idx + 1}`}
                    className={cn(
                      "relative aspect-[16/10] overflow-hidden rounded-xl border-2 transition-all cursor-pointer",
                      activeIndex === idx
                        ? "border-slate-900 ring-2 ring-slate-900/15"
                        : "border-transparent opacity-75 hover:opacity-100"
                    )}
                  >
                    <Image
                      src={src}
                      alt={`Thumbnail ${idx + 1}`}
                      fill
                      sizes="200px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </section>

            {/* Mobile Title & Quick Price Summary (Visible on mobile/tablet) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:hidden">
              <p className="text-xs font-semibold text-slate-500">
                {vehicle.year} • {vehicle.bodyType} • {vehicle.sellerType}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                {vehicle.make} {vehicle.model}
              </h1>
              <p className="text-sm text-slate-500">{vehicle.trim}</p>

              <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-4">
                <div>
                  <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                    {formatPrice(vehicle.price)}
                  </p>
                  {savings > 0 && (
                    <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                      {formatPrice(savings)} below market avg
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    Est. {formatPrice(payment.monthlyPayment)}/mo
                  </p>
                  <p className="text-xs text-slate-500">{loanTerm} mo @ {interestRate}%</p>
                </div>
              </div>
            </div>

            {/* Quick Highlights Bar */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Gauge, label: "Mileage", value: formatMileage(vehicle.mileage) },
                { icon: Settings2, label: "Transmission", value: vehicle.transmission },
                { icon: Fuel, label: "Fuel Type", value: vehicle.fuelType },
                { icon: MapPin, label: "Location", value: vehicle.location },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Icon className="h-3.5 w-3.5 text-slate-500" />
                      {stat.label}
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900 tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Overview Narrative + CarGurus-Style Deal Rating Meter */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Vehicle Overview</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {vehicle.description}
                </p>
              </div>

              {/* Price Analysis & Deal Rating Meter */}
              <div className="border-t border-slate-100 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                      Philippine Market Price Analysis
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {savings > 0
                        ? `${formatPrice(savings)} below market average (${formatPrice(vehicle.marketAvgPrice)})`
                        : `Priced in line with local market average (${formatPrice(vehicle.marketAvgPrice)})`}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-bold",
                      phOwnership.belowMarketPct >= 0.045
                        ? "bg-emerald-700 text-white"
                        : phOwnership.belowMarketPct >= 0.015
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-slate-100 text-slate-700"
                    )}
                  >
                    {phOwnership.belowMarketPct >= 0.045
                      ? "Great Deal"
                      : phOwnership.belowMarketPct >= 0.015
                      ? "Good Deal"
                      : "Fair Price"}
                  </span>
                </div>

                {/* 4-Segment Deal Gauge */}
                <div className="mt-4">
                  <div className="relative grid grid-cols-4 gap-1.5">
                    <div className="h-2 rounded-l-full bg-emerald-600" />
                    <div className="h-2 bg-emerald-400/80" />
                    <div className="h-2 bg-slate-300" />
                    <div className="h-2 rounded-r-full bg-slate-400" />
                    {/* Position Marker */}
                    <div
                      style={{
                        left: `${Math.min(
                          88,
                          Math.max(
                            8,
                            phOwnership.belowMarketPct >= 0.05
                              ? 14
                              : phOwnership.belowMarketPct >= 0.02
                              ? 36
                              : 58
                          )
                        )}%`,
                      }}
                      className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-slate-900 shadow-sm"
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-4 text-[11px] font-medium text-slate-500">
                    <span className="text-emerald-700 font-semibold">Great Deal</span>
                    <span>Good Deal</span>
                    <span>Fair</span>
                    <span className="text-right">Above Avg</span>
                  </div>
                </div>

                {/* Price History & Price-Drop Timeline */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    Price History
                  </p>
                  <div className="mt-2.5 space-y-2 text-xs">
                    {savings > 20000 && (
                      <div className="flex items-center justify-between rounded-lg bg-emerald-50/70 px-3 py-2 text-emerald-900">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <TrendingDown className="h-3.5 w-3.5 text-emerald-700" />
                          Price reduced by {formatPrice(Math.round(savings * 0.45 / 1000) * 1000)}
                        </span>
                        <span className="font-bold tabular-nums">
                          {formatPrice(vehicle.price)} · Current
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between px-3 py-1 text-slate-600">
                      <span>Initial verified listing</span>
                      <span className="font-medium tabular-nums">
                        {formatPrice(
                          savings > 20000
                            ? vehicle.price + Math.round((savings * 0.45) / 1000) * 1000
                            : vehicle.price
                        )}{" "}
                        · {vehicle.listedDaysAgo === 1 ? "Today" : `${vehicle.listedDaysAgo}d ago`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabbed Details: Key Specs, Inspection Checklist, Seller Info, History */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <Tabs defaultValue="specs">
                <TabsList aria-label="Vehicle detail sections">
                  <TabsTrigger value="specs">Key Specs</TabsTrigger>
                  <TabsTrigger value="inspection">
                    150-Pt Inspection ({vehicle.inspection.score}/150)
                  </TabsTrigger>
                  <TabsTrigger value="seller">Seller &amp; Ratings</TabsTrigger>
                  <TabsTrigger value="history">Vehicle History</TabsTrigger>
                </TabsList>

                {/* Tab 1: Key Specs */}
                <TabsContent value="specs" className="space-y-6">
                  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {[
                      { label: "Engine", value: vehicle.engine },
                      { label: "Horsepower", value: `${vehicle.horsepower} hp` },
                      { label: "Drivetrain", value: vehicle.drivetrain },
                      {
                        label: "Fuel Economy",
                        value: vehicle.fuelEconomy,
                      },
                      { label: "Exterior Color", value: vehicle.exteriorColor },
                      { label: "Interior Color", value: vehicle.interiorColor },
                      { label: "Body Style", value: vehicle.bodyType },
                      { label: "Stock #", value: vehicle.stockNumber },
                      { label: "VIN", value: vehicle.vin },
                    ].map((spec) => (
                      <div
                        key={spec.label}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <dt className="text-xs font-medium text-slate-500">{spec.label}</dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900 break-all tabular-nums">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Highlighted Features</h3>
                    <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {vehicle.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-center gap-2 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </TabsContent>

                {/* Tab 2: Inspection Checklist */}
                <TabsContent value="inspection" className="space-y-5">
                  <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold tabular-nums">
                        {vehicle.inspection.score}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-emerald-950">
                          Passed {vehicle.inspection.score} of 150 Inspection Points
                        </p>
                        <p className="text-xs text-emerald-800">
                          Inspected {vehicle.inspection.date} by {vehicle.inspection.inspector}
                        </p>
                      </div>
                    </div>
                    <Badge variant="verified" className="self-start sm:self-center bg-white">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Certified Report
                    </Badge>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {vehicle.inspection.categories.map((cat) => (
                      <div
                        key={cat.name}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-slate-900">{cat.name}</h3>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                            {cat.passed}/{cat.total} Passed
                          </span>
                        </div>
                        <ul className="mt-3 space-y-2">
                          {cat.items.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs text-slate-600"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Transparent Condition & Cosmetic Notes (Carsome / Carvana style) */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-slate-600">
                      Inspector Condition &amp; Cosmetic Notes
                    </h3>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2 text-xs text-slate-700">
                      <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                        <p className="font-semibold text-slate-900">Exterior &amp; Paint</p>
                        <p className="mt-1 text-slate-600">
                          Original factory paint depth verified on all major panels. Minor normal-use stone chip on front bumper lip noted during walkthrough.
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                        <p className="font-semibold text-slate-900">Cabin, Tires &amp; Flood Check</p>
                        <p className="mt-1 text-slate-600">
                          Dry carpet padding, clean seat rails, and zero silt under dashboard. All four tires have ~75% tread remaining; spare tire &amp; jack complete.
                        </p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 3: Seller Info & Ratings */}
                <TabsContent value="seller">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {vehicle.seller.name}
                          </h3>
                          {vehicle.seller.verified && (
                            <Badge variant="verified">
                              <ShieldCheck className="h-3 w-3 text-emerald-600" />
                              Verified {vehicle.sellerType}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-sm">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                            <Star className="h-4 w-4 fill-slate-900 text-slate-900" />
                            {vehicle.seller.rating.toFixed(1)}
                          </span>
                          <span className="text-slate-500">
                            ({vehicle.seller.reviewCount} verified reviews)
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveModal("message")}
                      >
                        <MessageSquare className="h-4 w-4" />
                        Contact Seller
                      </Button>
                    </div>

                    <div className="mt-5 grid gap-3 border-t border-slate-200/80 pt-4 text-sm text-slate-600 sm:grid-cols-3">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>{vehicle.seller.responseTime}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>{vehicle.seller.address}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="tabular-nums">{vehicle.seller.phone}</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 4: Vehicle History Summary */}
                <TabsContent value="history" className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                      <p className="text-xs font-semibold text-emerald-700">Accidents</p>
                      <p className="mt-1 text-xl font-extrabold text-emerald-950 tabular-nums">
                        {vehicle.history.accidents} Reported
                      </p>
                      <p className="mt-0.5 text-xs text-emerald-700">Clean structural history</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <p className="text-xs font-semibold text-slate-500">Previous Owners</p>
                      <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                        {vehicle.history.owners} Owner
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {vehicle.history.personalUse ? "Personal use only" : "Fleet use"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <p className="text-xs font-semibold text-slate-500">Service Records</p>
                      <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                        {vehicle.history.serviceRecords} Verified
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Last serviced {vehicle.history.lastServiceDate}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
                    <FileCheck2 className="h-5 w-5 text-slate-700 shrink-0" />
                    <span>
                      <strong>{vehicle.history.titleStatus}</strong> verified via LTO &amp; HPG clearance records. Guaranteed 100% flood-free, accident-free, and zero odometer tampering.
                    </span>
                  </div>
                </TabsContent>
              </Tabs>
            </section>

            {/* Interactive Financing / Monthly Payment Calculator */}
            <section
              aria-label="Financing calculator"
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                    <Calculator className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Monthly Payment Calculator
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live estimate for this {vehicle.year} {vehicle.make} {vehicle.model}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500">Est. Payment</p>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {formatPrice(payment.monthlyPayment)}
                    <span className="text-sm font-medium text-slate-500">/mo</span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  PH Bank DP Presets:
                </span>
                {[20, 30, 40].map((pct) => {
                  const targetDp = Math.round((vehicle.price * (pct / 100)) / 5000) * 5000;
                  const active = Math.abs(downPayment - targetDp) <= 5000;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDownPayment(targetDp)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                        active
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      {pct}% DP ({formatPrice(targetDp)})
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 grid gap-6 md:grid-cols-3">
                {/* Down Payment */}
                <div>
                  <div className="mb-2 flex justify-between text-xs font-semibold">
                    <span className="text-slate-600">Down Payment</span>
                    <span className="text-slate-900 tabular-nums">
                      {formatPrice(downPayment)}
                    </span>
                  </div>
                  <Slider
                    value={[downPayment]}
                    min={0}
                    max={Math.round(vehicle.price * 0.6)}
                    step={10000}
                    onValueChange={([v]) => setDownPayment(v)}
                    aria-label="Down payment amount"
                  />
                </div>

                {/* Loan Term 12-60 */}
                <div>
                  <div className="mb-2 flex justify-between text-xs font-semibold">
                    <span className="text-slate-600">Loan Term</span>
                    <span className="text-slate-900 tabular-nums">{loanTerm} months</span>
                  </div>
                  <Slider
                    value={[loanTerm]}
                    min={12}
                    max={60}
                    step={12}
                    onValueChange={([v]) => setLoanTerm(v)}
                    aria-label="Loan term in months"
                  />
                  <div className="mt-1 flex justify-between text-[10px] text-slate-400 tabular-nums">
                    <span>12m</span>
                    <span>24m</span>
                    <span>36m</span>
                    <span>48m</span>
                    <span>60m</span>
                  </div>
                </div>

                {/* Interest Rate */}
                <div>
                  <div className="mb-2 flex justify-between text-xs font-semibold">
                    <span className="text-slate-600">Interest Rate (APR)</span>
                    <span className="text-slate-900 tabular-nums">
                      {interestRate.toFixed(2)}%
                    </span>
                  </div>
                  <Slider
                    value={[interestRate]}
                    min={2.5}
                    max={14.0}
                    step={0.1}
                    onValueChange={([v]) => setInterestRate(v)}
                    aria-label="Interest rate APR"
                  />
                </div>
              </div>

              {/* Trade-In Value Deduction (Carvana / AutoDeal style) */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-slate-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Trade-In Value Credit
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Deduct your current car&apos;s estimated value from your loan &amp; cash-out
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-700 tabular-nums">
                    {tradeInValue > 0 ? `-${formatPrice(tradeInValue)}` : "None"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {[0, 250000, 450000, 650000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setTradeInValue(Math.min(val, Math.round(vehicle.price * 0.6)))
                      }
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                        tradeInValue === val
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      {val === 0 ? "No Trade-In" : formatPrice(val)}
                    </button>
                  ))}
                </div>

                <div className="mt-3">
                  <Slider
                    value={[tradeInValue]}
                    min={0}
                    max={Math.min(900000, Math.round(vehicle.price * 0.65))}
                    step={25000}
                    onValueChange={([v]) => setTradeInValue(v)}
                    aria-label="Trade-in credit value"
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4 text-center text-xs">
                <div>
                  <p className="text-slate-500">Loan Amount</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {formatPrice(payment.loanAmount)}
                  </p>
                </div>
                <div className="border-x border-slate-200">
                  <p className="text-slate-500">Total Interest</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {formatPrice(payment.totalInterest)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Total Est. Cost</p>
                  <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                    {formatPrice(payment.totalCost)}
                  </p>
                </div>
              </div>

              {/* PH Bank All-In Cash-Out Breakdown */}
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Estimated PH Bank Cash-Out Breakdown
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Includes DP, Chattel Mortgage (~2.5%), 1st-Yr Comprehensive Insurance &amp; LTO Transfer
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                    {formatPrice(phOwnership.totalCashOut)}
                  </p>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-slate-500">Down Payment</dt>
                    <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                      {formatPrice(downPayment)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Chattel Mortgage</dt>
                    <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                      {formatPrice(phOwnership.chattelFee)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">1st-Yr Insurance</dt>
                    <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                      {formatPrice(phOwnership.annualInsurance)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">LTO Transfer</dt>
                    <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                      {formatPrice(phOwnership.ltoTransfer)}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Monthly Ownership Cost & Market Offer Guide */}
            <section
              aria-label="Monthly ownership cost and offer guide"
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    Total Ownership Estimate
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                    Monthly running cost &amp; offer guide
                  </h2>
                  <p className="text-xs text-slate-500">
                    Includes loan amortization, fuel ({phOwnership.kmPerLiter} km/L at ₱{phOwnership.pumpPrice}/L), insurance &amp; PMS reserve
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500">Est. total / month</p>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {formatPrice(phOwnership.trueMonthlyCost)}
                    <span className="text-sm font-medium text-slate-500">/mo</span>
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-600">Your Daily Commute</span>
                  <span className="text-slate-900 tabular-nums">
                    {dailyKm} km/day (~{dailyKm * 26} km/mo)
                  </span>
                </div>
                <Slider
                  value={[dailyKm]}
                  min={10}
                  max={120}
                  step={5}
                  onValueChange={([v]) => setDailyKm(v)}
                  aria-label="Daily commute distance in kilometers"
                />
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-slate-500">Monthly Amortization</p>
                  <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                    {formatPrice(payment.monthlyPayment)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-slate-500">Est. Monthly Fuel</p>
                  <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                    {formatPrice(phOwnership.monthlyFuel)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-slate-500">Insurance &amp; PMS Reserve</p>
                  <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                    {formatPrice(phOwnership.monthlyUpkeepReserve)}
                  </p>
                </div>
              </div>

              {/* Market Offer Guidance */}
              <div className="mt-5 flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    Market Offer Guidance
                  </p>
                  <p className="mt-1 text-sm text-slate-800">
                    Suggested opening offer:{" "}
                    <strong className="tabular-nums">
                      {formatPrice(phOwnership.offerRangeLow)} – {formatPrice(phOwnership.suggestedOffer)}
                    </strong>
                    .{" "}
                    {phOwnership.belowMarketPct >= 0.05
                      ? "This unit is already priced aggressively below market average, so keep your offer tight."
                      : "Comparable units in this hub trade 3–5% below asking price for cash or pre-approved bank buyers."}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0"
                  onClick={() => {
                    setOfferAmount(String(phOwnership.suggestedOffer));
                    setActiveModal("offer");
                  }}
                >
                  Offer {formatPrice(phOwnership.suggestedOffer)}
                </Button>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Sticky Price & Action Card (Desktop) */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-20 space-y-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-slate-500">
                    {vehicle.year} • {vehicle.bodyType} • {vehicle.sellerType}
                  </p>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      coding.isExempt
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {coding.label}
                  </span>
                </div>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                  {vehicle.make} {vehicle.model}
                </h1>
                <p className="text-sm text-slate-500">{vehicle.trim}</p>

                <div className="mt-5 border-y border-slate-100 py-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                      {formatPrice(vehicle.price)}
                    </span>
                    <span className="text-sm font-semibold text-slate-600 tabular-nums">
                      Est. {formatPrice(payment.monthlyPayment)}/mo
                    </span>
                  </div>
                  {savings > 0 && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 tabular-nums">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {formatPrice(savings)} below market average ({formatPrice(vehicle.marketAvgPrice)})
                    </p>
                  )}
                </div>

                {/* Primary CTAs */}
                <div className="mt-5 space-y-2.5">
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={() => setActiveModal("test-drive")}
                  >
                    <Calendar className="h-4 w-4" />
                    Book a Test Drive
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full"
                    onClick={() => setActiveModal("message")}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message Seller
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setActiveModal("offer")}
                  >
                    <Banknote className="h-4 w-4" />
                    Make an Offer
                  </Button>

                  {/* PH Quick Chat Deep-Links */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={viberUrl}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <Phone className="h-3.5 w-3.5 text-slate-500" />
                      Chat on Viber
                    </a>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
                      WhatsApp
                    </a>
                  </div>
                </div>

                {/* Trust Mini-List */}
                <div className="mt-5 space-y-2 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>150-point inspected, flood-free &amp; LTO OR/CR verified</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>7-day / 400-km money-back guarantee</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Similar Vehicles Section */}
        <section className="mt-16 border-t border-slate-200 pt-12">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                Similar Vehicles You May Like
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Comparable verified listings in this price and body class
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/cars?bodyType=${vehicle.bodyType}`}>See More</Link>
            </Button>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {similarVehicles.map((car) => (
              <VehicleCard key={car.id} vehicle={car} />
            ))}
          </div>
        </section>
      </div>

      {/* FIXED MOBILE BOTTOM CTA BAR */}
      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-3 pb-safe backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <div className="mr-1 shrink-0">
            <p className="text-base font-extrabold text-slate-900 tabular-nums leading-tight">
              {formatPrice(vehicle.price)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {formatPrice(payment.monthlyPayment)}/mo
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => setActiveModal("message")}
          >
            Message
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            onClick={() => setActiveModal("offer")}
          >
            Offer
          </Button>
          <Button
            size="sm"
            className="flex-[1.3]"
            onClick={() => setActiveModal("test-drive")}
          >
            Test Drive
          </Button>
        </div>
      </div>

      {/* LIGHTBOX MODAL */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vehicle photo lightbox"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-4 backdrop-blur-sm"
        >
          <div className="flex w-full max-w-5xl items-center justify-between pb-4 text-white">
            <p className="text-sm font-semibold">
              {vehicle.year} {vehicle.make} {vehicle.model} —{" "}
              <span className="tabular-nums text-slate-400">
                {activeIndex + 1} / {totalImages}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close lightbox"
              className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="relative aspect-[16/10] w-full max-w-5xl overflow-hidden rounded-2xl bg-slate-900"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <motion.div
              key={activeIndex}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="relative h-full w-full"
            >
              <Image
                src={vehicle.images[activeIndex]}
                alt={`Full view ${activeIndex + 1}`}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </motion.div>

            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto max-w-full">
            {vehicle.images.map((src, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer",
                  idx === activeIndex ? "border-blue-500" : "border-transparent opacity-50 hover:opacity-100"
                )}
              >
                <Image src={src} alt={`Preview ${idx + 1}`} fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ACTION MODAL (Test Drive / Message / Offer) */}
      <Dialog open={activeModal !== null} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {activeModal === "test-drive" && "Book a Test Drive"}
              {activeModal === "message" && `Message ${vehicle.seller.name}`}
              {activeModal === "offer" && "Make an Offer"}
            </DialogTitle>
            <DialogDescription>
              {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim} •{" "}
              {formatPrice(vehicle.price)}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleActionSubmit} className="space-y-4 pt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">Your Name</label>
                <Input
                  required
                  placeholder="Miguel Santos"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Email</label>
                <Input
                  required
                  type="email"
                  placeholder="miguel@example.ph"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            {activeModal === "test-drive" && (
              <div>
                <label className="text-xs font-semibold text-slate-700">Preferred Date</label>
                <Input
                  required
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            )}

            {activeModal === "offer" && (
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Your Offer (PHP)
                </label>
                <Input
                  required
                  type="number"
                  min={50000}
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="mt-1 tabular-nums font-bold"
                />
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Listed price: {formatPrice(vehicle.price)} • Market avg:{" "}
                  {formatPrice(vehicle.marketAvgPrice)}
                </p>
              </div>
            )}

            {activeModal === "message" && (
              <div>
                <label className="text-xs font-semibold text-slate-700">Message</label>
                <textarea
                  required
                  rows={4}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveModal(null)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {activeModal === "test-drive" && "Confirm Test Drive"}
                {activeModal === "message" && "Send Message"}
                {activeModal === "offer" && "Submit Offer"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
