"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  Search,
  ShieldCheck,
  Award,
  BadgeCheck,
  Banknote,
  ArrowRight,
  CheckCircle2,
  Calculator,
  Car,
  Truck,
  Compass,
  Gauge,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";
import {
  VEHICLES,
  MAKES,
  BODY_TYPES,
  LOCATIONS,
  BodyType,
} from "@/lib/mock-data";
import { calculateMonthlyPayment, cn, formatMileage, formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { VehicleCard } from "@/components/cars/vehicle-card";
import { useMarketplace } from "@/components/providers/marketplace-provider";

const HERO_STAGGER = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const HERO_ITEM = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

const BODY_TABS: { id: "All" | BodyType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "All", label: "All Types", icon: Compass },
  { id: "SUV", label: "SUV", icon: Car },
  { id: "Sedan", label: "Sedan", icon: Car },
  { id: "Hatchback", label: "Hatchback", icon: Gauge },
  { id: "Pickup", label: "Pickup", icon: Truck },
  { id: "Van", label: "Van", icon: Car },
];

export function HomeClient() {
  const router = useRouter();
  const { publishedListings } = useMarketplace();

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
  const heroImageY = useTransform(scrollYProgress, [0, 1], [0, 42]);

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
      {/* 1. HERO SECTION */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50/70 to-[#F8FAFC] pt-10 pb-16 lg:pt-16 lg:pb-24"
      >
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-blue-100/50 blur-3xl" />
        <div className="pointer-events-none absolute -left-32 top-40 h-80 w-80 rounded-full bg-emerald-100/40 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <motion.div
              variants={HERO_STAGGER}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7"
            >
              <motion.div variants={HERO_ITEM}>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  150-Point Inspected • 7-Day Money-Back Guarantee
                </span>
              </motion.div>

              <motion.h1
                variants={HERO_ITEM}
                className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
              >
                Buy a used car with{" "}
                <span className="text-blue-600">zero guesswork.</span>
              </motion.h1>

              <motion.p
                variants={HERO_ITEM}
                className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg"
              >
                Every vehicle on AutoTrust is mechanically verified, priced transparently against real market data, and ready for instant financing or home delivery.
              </motion.p>

              {/* Hero Quick-Search Bar */}
              <motion.form
                variants={HERO_ITEM}
                onSubmit={handleQuickSearch}
                className="mt-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/5 sm:p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="hero-make"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1"
                    >
                      Make
                    </label>
                    <select
                      id="hero-make"
                      value={make}
                      onChange={(e) => setMake(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                      <option value="">All Makes</option>
                      {MAKES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="hero-model"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1"
                    >
                      Model or Keyword
                    </label>
                    <Input
                      id="hero-model"
                      placeholder="e.g. Vios, Fortuner, Innova..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="bg-slate-50/70 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="hero-price"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1"
                    >
                      Max Price
                    </label>
                    <select
                      id="hero-price"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                      <option value="">Any Price</option>
                      <option value="650000">Under ₱650,000</option>
                      <option value="950000">Under ₱950,000</option>
                      <option value="1400000">Under ₱1,400,000</option>
                      <option value="2000000">Under ₱2,000,000</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="hero-location"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1"
                    >
                      Location
                    </label>
                    <select
                      id="hero-location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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

                <div className="mt-3 flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {VEHICLES.length} Verified Cars Ready
                    </span>
                    <span className="hidden sm:inline text-slate-300">•</span>
                    <span>No hidden dealer fees</span>
                  </div>
                  <Button type="submit" size="lg" className="w-full sm:w-auto">
                    <Search className="h-4 w-4" />
                    Search Cars
                  </Button>
                </div>
              </motion.form>
            </motion.div>

            {/* Hero Visual with Subtle Parallax */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.15, ease: "easeOut" }}
              style={{ y: heroImageY }}
              className="relative lg:col-span-5"
            >
              <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-2.5 shadow-2xl shadow-slate-900/10">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100">
                  <Image
                    src={VEHICLES[0].images[0]}
                    alt={`${VEHICLES[0].year} ${VEHICLES[0].make} ${VEHICLES[0].model} featured vehicle`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/10 to-transparent" />

                  <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm backdrop-blur-sm">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    150/150 Inspection Passed
                  </div>

                  <Link
                    href={`/cars/${VEHICLES[0].id}`}
                    className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between rounded-xl bg-white/95 p-3.5 shadow-lg backdrop-blur-md transition-transform hover:scale-[1.01]"
                  >
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                        Featured Deal
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        {VEHICLES[0].year} {VEHICLES[0].make} {VEHICLES[0].model}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" /> {VEHICLES[0].location} • {formatMileage(VEHICLES[0].mileage)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {formatPrice(VEHICLES[0].price)}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-600 tabular-nums">
                        Save {formatPrice(VEHICLES[0].marketAvgPrice - VEHICLES[0].price)}
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. BODY TYPE SELECTOR + FEATURED & RECENTLY VERIFIED */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Hand-Picked Inventory
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Featured &amp; Recently Verified
            </h2>
          </div>
          <Button asChild variant="outline" size="sm" className="self-start sm:self-auto">
            <Link href="/cars">
              Browse All {VEHICLES.length} Cars
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Animated Body Type Tabs (layoutId) */}
        <div
          role="tablist"
          aria-label="Filter featured vehicles by body type"
          className="mt-6 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar"
        >
          {BODY_TABS.map((tab) => {
            const active = selectedBody === tab.id;
            const Icon = tab.icon;
            const count =
              tab.id === "All"
                ? VEHICLES.length
                : VEHICLES.filter((v) => v.bodyType === tab.id).length;

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedBody(tab.id)}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
                  active ? "text-white" : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="activeBodyTab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-slate-900 shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                      active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-600"
                    )}
                  >
                    {count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Vehicle Cards Grid (Horizontal swipe feel on mobile, 3-col on desktop) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedBody}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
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

      {/* 3. TRUST & HOW IT WORKS (Scroll-Triggered whileInView) */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/80 bg-white py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45 }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Built for Confidence
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Why thousands trust AutoTrust for their next car
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              We eliminate haggling, hidden damage, and surprise fees with ASE-certified inspections and real-time market transparency.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: "150-Point Inspection",
                desc: "Every car passes a comprehensive powertrain, frame, tire, and road-test inspection by ASE Master Technicians.",
              },
              {
                icon: Award,
                title: "12-Month Warranty",
                desc: "Drive worry-free with complimentary 12-month / 20,000-km powertrain coverage and a 7-day return window.",
              },
              {
                icon: BadgeCheck,
                title: "Verified Sellers",
                desc: "Both certified dealers and private sellers undergo identity, title, and history verification before listing.",
              },
              {
                icon: Banknote,
                title: "Transparent Pricing",
                desc: "See real-time market comparisons and upfront out-the-door numbers—never any surprise doc or add-on fees.",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  className="group rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 shadow-2xs transition-colors group-hover:border-blue-200 group-hover:text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. QUICK MONTHLY PAYMENT ESTIMATOR PREVIEW */}
      <section
        id="financing"
        className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="grid lg:grid-cols-12">
            {/* Left Controls */}
            <div className="p-6 sm:p-10 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <Calculator className="h-3.5 w-3.5" />
                Financing Made Simple
              </div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Estimate your monthly payment
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Adjust price, down payment, and loan term to find cars that fit your monthly budget—zero impact on your credit score.
              </p>

              <div className="mt-8 space-y-6">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700">Vehicle Price</span>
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
                    <span className="font-semibold text-slate-700">Down Payment</span>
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

                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-700">Loan Term</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {estTerm} months
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[24, 36, 48, 60].map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setEstTerm(term)}
                          className={cn(
                            "rounded-xl border py-2 text-xs font-bold tabular-nums transition-colors cursor-pointer",
                            estTerm === term
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          )}
                        >
                          {term}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-700">Est. APR</span>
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
            <div className="flex flex-col justify-between bg-slate-900 p-6 text-white sm:p-10 lg:col-span-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Estimated Monthly Payment
                </p>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-5xl font-extrabold tracking-tight tabular-nums">
                    {formatPrice(paymentSummary.monthlyPayment)}
                  </span>
                  <span className="text-base font-medium text-slate-400">/mo</span>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Based on {estTerm} months at {estRate.toFixed(1)}% APR with{" "}
                  {formatPrice(estDown)} down.
                </p>

                <dl className="mt-8 space-y-3 border-t border-slate-800 pt-6 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Loan Amount</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatPrice(paymentSummary.loanAmount)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Est. Total Interest</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatPrice(paymentSummary.totalInterest)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-3">
                    <dt className="text-slate-300 font-medium">Total Cost</dt>
                    <dd className="font-bold text-emerald-400 tabular-nums">
                      {formatPrice(paymentSummary.totalCost)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-8 space-y-3">
                <Button asChild size="lg" className="w-full bg-blue-600 hover:bg-blue-500">
                  <Link href={`/cars?maxPrice=${estPrice}`}>
                    <SlidersHorizontal className="h-4 w-4" />
                    Shop Cars Under {formatPrice(estPrice)}
                  </Link>
                </Button>
                <p className="text-center text-[11px] text-slate-400">
                  Pre-qualify in 2 minutes • No credit score impact
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 5. SELLER CTA BANNER */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-12 text-white shadow-xl shadow-blue-600/15 sm:px-12 lg:flex lg:items-center lg:justify-between lg:py-16"
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="relative max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <BadgeCheck className="h-3.5 w-3.5" />
              Instant Valuation &amp; Verified Buyers
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Sell Your Car in Minutes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-blue-100 sm:text-base">
              Enter your VIN or license plate, snap a few photos, and reach thousands of pre-qualified buyers—or accept an instant cash offer with free pickup.
            </p>
          </div>
          <div className="relative mt-8 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Button
              asChild
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50 shadow-md"
            >
              <Link href="/sell">
                Start Listing Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
