"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  Search,
  ArrowRight,
  Check,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  VEHICLES,
  MAKES,
  LOCATIONS,
  BodyType,
} from "@/lib/mock-data";
import { calculateMonthlyPayment, cn, formatMileage, formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { VehicleCard } from "@/components/cars/vehicle-card";
import { useMarketplace } from "@/components/providers/marketplace-provider";

const BODY_TABS: { id: "All" | BodyType; label: string }[] = [
  { id: "All", label: "All vehicles" },
  { id: "SUV", label: "SUV" },
  { id: "Sedan", label: "Sedan" },
  { id: "Hatchback", label: "Hatchback" },
  { id: "Pickup", label: "Pickup" },
  { id: "Van", label: "Van / MPV" },
];

const QUICK_SHORTCUTS = [
  { label: "Toyota Vios", href: "/cars?q=Vios" },
  { label: "Fortuner", href: "/cars?q=Fortuner" },
  { label: "Innova Diesel", href: "/cars?q=Innova" },
  { label: "Under ₱800k", href: "/cars?maxPrice=800000" },
  { label: "Coding-Exempt Hybrids", href: "/cars?fuelType=Hybrid" },
];

export function HomeClient() {
  const router = useRouter();
  const { publishedListings, recentlyViewedIds, listings } = useMarketplace();

  const recentlyViewedVehicles = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => listings.find((v) => v.id === id))
        .filter((v): v is NonNullable<typeof v> => Boolean(v))
        .slice(0, 4),
    [recentlyViewedIds, listings]
  );

  // Quick-search state
  const [make, setMake] = useState("");
  const [query, setQuery] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [location, setLocation] = useState("");

  // Animated body-type filter tab
  const [selectedBody, setSelectedBody] = useState<"All" | BodyType>("All");

  // Quick monthly payment estimator state (PHP)
  const [estPrice, setEstPrice] = useState(950000);
  const [estDown, setEstDown] = useState(190000);
  const [estTerm, setEstTerm] = useState(60);
  const [estRate, setEstRate] = useState(8.5);

  // Subtle hero parallax
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], [0, 24]);

  const paymentSummary = useMemo(
    () => calculateMonthlyPayment(estPrice, estDown, estTerm, estRate),
    [estPrice, estDown, estTerm, estRate]
  );

  const displayedVehicles = useMemo(() => {
    const pool =
      selectedBody === "All"
        ? publishedListings
        : publishedListings.filter((v) => v.bodyType === selectedBody);
    return pool.slice(0, 6);
  }, [selectedBody, publishedListings]);

  const featuredLead = publishedListings[0] || VEHICLES[0];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (make) params.set("make", make);
    if (query.trim()) params.set("q", query.trim());
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (location) params.set("location", location);
    router.push(`/cars${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="flex flex-col">
      {/* 1. EDITORIAL MARKETPLACE HERO */}
      <section
        ref={heroRef}
        className="border-b border-slate-200 bg-white pt-10 pb-12 lg:pt-14 lg:pb-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Headline + Unified Search Bar */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="lg:col-span-7 lg:pt-2"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                Metro Manila · Cavite · Cebu
              </p>

              <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl lg:text-[2.85rem] lg:leading-[1.1]">
                Find a verified used car you can actually trust.
              </h1>

              <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
                Every unit is inspected on 150 mechanical and flood-check points with verified LTO OR/CR papers and upfront PHP pricing.
              </p>

              {/* Segmented Marketplace Search Bar */}
              <form
                onSubmit={handleQuickSearch}
                className="mt-7 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs transition-shadow focus-within:border-slate-900 focus-within:shadow-sm"
              >
                <div className="grid divide-y divide-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-12 lg:divide-x">
                  <div className="p-3 lg:col-span-3">
                    <label
                      htmlFor="hero-make"
                      className="block text-[11px] font-semibold text-slate-500"
                    >
                      Make
                    </label>
                    <select
                      id="hero-make"
                      value={make}
                      onChange={(e) => setMake(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-slate-900 focus:outline-none cursor-pointer"
                    >
                      <option value="">Any make</option>
                      {MAKES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3 lg:col-span-3">
                    <label
                      htmlFor="hero-model"
                      className="block text-[11px] font-semibold text-slate-500"
                    >
                      Model
                    </label>
                    <input
                      id="hero-model"
                      type="text"
                      placeholder="Vios, Fortuner..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>

                  <div className="p-3 lg:col-span-3">
                    <label
                      htmlFor="hero-price"
                      className="block text-[11px] font-semibold text-slate-500"
                    >
                      Max budget
                    </label>
                    <select
                      id="hero-price"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-slate-900 tabular-nums focus:outline-none cursor-pointer"
                    >
                      <option value="">Any price</option>
                      <option value="650000">Under ₱650,000</option>
                      <option value="950000">Under ₱950,000</option>
                      <option value="1400000">Under ₱1,400,000</option>
                      <option value="2000000">Under ₱2,000,000</option>
                    </select>
                  </div>

                  <div className="p-3 lg:col-span-3">
                    <label
                      htmlFor="hero-location"
                      className="block text-[11px] font-semibold text-slate-500"
                    >
                      Location
                    </label>
                    <select
                      id="hero-location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-slate-900 focus:outline-none cursor-pointer"
                    >
                      <option value="">All Philippines</option>
                      {LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-3 py-2.5">
                  <span className="text-xs text-slate-600 tabular-nums">
                    <strong className="font-semibold text-slate-900">
                      {publishedListings.length}
                    </strong>{" "}
                    inspected cars available today
                  </span>
                  <Button type="submit" size="sm">
                    <Search className="h-3.5 w-3.5" />
                    Search
                  </Button>
                </div>
              </form>

              {/* Popular Search Shortcuts */}
              <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
                <span className="text-slate-400 font-medium">Popular:</span>
                {QUICK_SHORTCUTS.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Right: Clean Uncluttered Featured Listing Frame */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: "easeOut" }}
              style={{ y: heroImageY }}
              className="lg:col-span-5"
            >
              <Link
                href={`/cars/${featuredLead.id}`}
                className="group block overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <Image
                    src={featuredLead.images[0]}
                    alt={`${featuredLead.year} ${featuredLead.make} ${featuredLead.model}`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      150/150 Inspected · Clean OR/CR
                    </span>
                    <span className="text-slate-400">Featured</span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-slate-900 group-hover:underline">
                        {featuredLead.year} {featuredLead.make} {featuredLead.model}
                      </p>
                      <p className="truncate text-xs text-slate-500 tabular-nums">
                        {featuredLead.trim} · {formatMileage(featuredLead.mileage)} · {featuredLead.location}
                      </p>
                    </div>
                    <p className="shrink-0 text-lg font-bold text-slate-900 tabular-nums">
                      {formatPrice(featuredLead.price)}
                    </p>
                  </div>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. RECENTLY VIEWED + SHOP BY BRAND + INVENTORY */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Recently Viewed Strip (Shows automatically once user views cars) */}
        {recentlyViewedVehicles.length > 0 && (
          <div className="mb-10 border-b border-slate-200 pb-8">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
                Recently viewed
              </p>
              <Link
                href="/saved"
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Saved &amp; compare
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewedVehicles.map((car) => (
                <Link
                  key={car.id}
                  href={`/cars/${car.id}`}
                  className="group flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5 transition-colors hover:border-slate-400"
                >
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-slate-100">
                    <Image
                      src={car.images[0]}
                      alt={`${car.year} ${car.make} ${car.model}`}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 group-hover:underline">
                      {car.year} {car.make} {car.model}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900 tabular-nums">
                      {formatPrice(car.price)}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {car.location}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Shop by Brand (AutoDeal / Carsome style) */}
        <div className="mb-10 border-b border-slate-200 pb-8">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
              Shop by brand
            </p>
            <Link
              href="/cars"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              All brands
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {MAKES.map((brand) => {
              const count = publishedListings.filter((v) => v.make === brand).length;
              return (
                <Link
                  key={brand}
                  href={`/cars?make=${encodeURIComponent(brand)}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  <span>{brand}</span>
                  <span className="text-xs font-medium text-slate-400 tabular-nums">
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
              Recently inspected inventory
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Browse by body style—every unit includes full inspection notes and upfront pricing.
            </p>
          </div>
          <Link
            href="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-blue-700 transition-colors"
          >
            View all {publishedListings.length} cars
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Clean Segmented Tabs with layoutId underline */}
        <div
          role="tablist"
          aria-label="Filter featured vehicles by body type"
          className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-slate-200 no-scrollbar"
        >
          {BODY_TABS.map((tab) => {
            const active = selectedBody === tab.id;
            const count =
              tab.id === "All"
                ? publishedListings.length
                : publishedListings.filter((v) => v.bodyType === tab.id).length;

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedBody(tab.id)}
                className={cn(
                  "relative shrink-0 px-3.5 pb-3 pt-2 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none",
                  active
                    ? "font-semibold text-slate-900"
                    : "text-slate-500 hover:text-slate-900"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>{tab.label}</span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {count}
                  </span>
                </span>
                {active && (
                  <motion.span
                    layoutId="activeBodyTab"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-900"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Vehicle Cards Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedBody}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {displayedVehicles.map((vehicle, index) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                priority={index < 3}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* 3. EDITORIAL TRUST & PROCESS SECTION */}
      <section
        id="how-it-works"
        className="border-y border-slate-200 bg-white py-14 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Metrics Strip */}
          <div className="grid grid-cols-2 gap-6 border-b border-slate-200 pb-10 lg:grid-cols-4">
            {[
              { value: "150-point", label: "Mechanical & flood-free check" },
              { value: "100%", label: "LTO OR/CR & HPG verified" },
              { value: "12 months", label: "Powertrain warranty included" },
              { value: "7 days", label: "400-km return guarantee" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* 3-Step Editorial Columns */}
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Inspected before listing",
                desc: "Licensed technicians check engine compression, OBD-II diagnostics, underchassis, carpet moisture, and paint depth before a car goes live.",
              },
              {
                step: "02",
                title: "Real Philippine market pricing",
                desc: "Every listing shows how its price compares to local market averages in Metro Manila, Cavite, and Cebu—no surprise dealer add-ons.",
              },
              {
                step: "03",
                title: "Bank financing & transfer handled",
                desc: "Estimate your exact 20%–40% down payment, chattel mortgage, and insurance upfront, then book a viewing or home test drive.",
              },
            ].map((col, idx) => (
              <motion.div
                key={col.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <span className="font-mono text-xs font-semibold text-slate-400">
                  {col.step}
                </span>
                <h3 className="mt-2 text-base font-bold text-slate-900">
                  {col.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {col.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. MONTHLY PAYMENT ESTIMATOR */}
      <section
        id="financing"
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid lg:grid-cols-12">
            {/* Left Controls */}
            <div className="p-6 sm:p-9 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
                Financing Calculator
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-[-0.02em] text-slate-900">
                Check what fits your monthly budget
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Model standard Philippine bank auto-loan terms (20%–40% down payment, 12–60 months).
              </p>

              <div className="mt-7 space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">Vehicle price</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatPrice(estPrice)}
                    </span>
                  </div>
                  <Slider
                    value={[estPrice]}
                    min={400000}
                    max={2500000}
                    step={25000}
                    onValueChange={([val]) => {
                      setEstPrice(val);
                      if (estDown > val * 0.6) setEstDown(Math.round(val * 0.2));
                    }}
                    aria-label="Vehicle Price"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">Down payment</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatPrice(estDown)}
                    </span>
                  </div>
                  <Slider
                    value={[estDown]}
                    min={0}
                    max={Math.round(estPrice * 0.6)}
                    step={10000}
                    onValueChange={([val]) => setEstDown(val)}
                    aria-label="Down Payment"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">Loan term</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {estTerm} months
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[24, 36, 48, 60].map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setEstTerm(term)}
                          className={cn(
                            "rounded-lg border py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                            estTerm === term
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          )}
                        >
                          {term}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">Est. APR</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {estRate.toFixed(1)}%
                      </span>
                    </div>
                    <Slider
                      value={[estRate]}
                      min={2.9}
                      max={12.9}
                      step={0.1}
                      onValueChange={([val]) => setEstRate(val)}
                      aria-label="Estimated APR"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Result Summary */}
            <div className="flex flex-col justify-between border-t border-slate-200 bg-slate-50 p-6 sm:p-9 lg:col-span-5 lg:border-l lg:border-t-0">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
                  Estimated Monthly Amortization
                </p>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {formatPrice(paymentSummary.monthlyPayment)}
                  </span>
                  <span className="text-sm font-medium text-slate-500">/mo</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {estTerm} months at {estRate.toFixed(1)}% APR ·{" "}
                  {formatPrice(estDown)} down payment
                </p>

                <dl className="mt-7 space-y-2.5 border-t border-slate-200 pt-5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Loan amount</dt>
                    <dd className="font-semibold text-slate-900 tabular-nums">
                      {formatPrice(paymentSummary.loanAmount)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Est. total interest</dt>
                    <dd className="font-semibold text-slate-900 tabular-nums">
                      {formatPrice(paymentSummary.totalInterest)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2.5">
                    <dt className="font-semibold text-slate-900">Total est. cost</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      {formatPrice(paymentSummary.totalCost)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-7">
                <Button asChild size="lg" className="w-full">
                  <Link href={`/cars?maxPrice=${estPrice}`}>
                    <SlidersHorizontal className="h-4 w-4" />
                    Shop cars under {formatPrice(estPrice)}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CLEAN EDITORIAL SELLER BANNER */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="rounded-xl bg-slate-900 px-6 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between lg:py-12">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
              Selling your car? List it in minutes.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Skip lowballers and bogus inquiries. Get an instant Philippine market valuation, free mobile inspection, and direct offers from verified buyers.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
              {[
                "Zero listing fees",
                "Verified buyers only",
                "Free 150-pt inspection",
              ].map((pt) => (
                <li key={pt} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 lg:mt-0 lg:shrink-0">
            <Button
              asChild
              size="lg"
              className="bg-white text-slate-900 hover:bg-slate-100"
            >
              <Link href="/sell">
                Start listing free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
