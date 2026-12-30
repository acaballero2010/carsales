"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  ArrowUpDown,
  CarFront,
  ArrowRight,
  GitCompareArrows,
  Loader2,
  MapPin,
  Bell,
} from "lucide-react";
import {
  VEHICLES,
  MAKES,
  BODY_TYPES,
  TRANSMISSIONS,
  FUEL_TYPES,
  COLORS,
  LOCATIONS,
  getColorGroup,
  BodyType,
  TransmissionType,
  FuelType,
  SellerType,
} from "@/lib/mock-data";
import { cn, formatMileage, formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { VehicleCard } from "@/components/cars/vehicle-card";
import { VehicleCardSkeleton } from "@/components/cars/vehicle-card-skeleton";
import { useMarketplace } from "@/components/providers/marketplace-provider";

type SortOption = "best" | "price-asc" | "newest" | "mileage-asc";

type HubKey = "all" | "south" | "central" | "north" | "visayas";

const PH_HUBS: { id: HubKey; label: string; cities: string[] }[] = [
  { id: "all", label: "All Philippines", cities: [] },
  {
    id: "south",
    label: "South Metro & Cavite",
    cities: ["Las Piñas, Metro Manila", "Alabang, Muntinlupa", "Bacoor, Cavite"],
  },
  {
    id: "central",
    label: "Makati, BGC & Pasig",
    cities: ["Makati, Metro Manila", "BGC, Taguig", "Pasig, Metro Manila"],
  },
  { id: "north", label: "Quezon City", cities: ["Quezon City"] },
  { id: "visayas", label: "Cebu", cities: ["Cebu City"] },
];

interface FilterState {
  query: string;
  make: string;
  bodyTypes: BodyType[];
  minYear: number;
  maxYear: number;
  maxPrice: number;
  maxMileage: number;
  transmissions: TransmissionType[];
  fuelTypes: FuelType[];
  colors: string[];
  sellerType: "All" | SellerType;
  location: string;
  hub: HubKey;
}

const DEFAULT_FILTERS: FilterState = {
  query: "",
  make: "",
  bodyTypes: [],
  minYear: 2020,
  maxYear: 2024,
  maxPrice: 2500000,
  maxMileage: 100000,
  transmissions: [],
  fuelTypes: [],
  colors: [],
  sellerType: "All",
  location: "",
  hub: "all",
};

export function BrowseClient() {
  const searchParams = useSearchParams();
  const { publishedListings, compareIds, clearCompare, saveSearch } = useMarketplace();

  // AI Car Match Concierge state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    recommendedIds: string[];
    summary: string;
    filters: {
      maxPrice?: number;
      bodyTypes?: BodyType[];
      fuelTypes?: FuelType[];
      location?: string;
      make?: string;
    };
    poweredBy: string;
  } | null>(null);

  const [filters, setFilters] = useState<FilterState>(() => {
    const initial = { ...DEFAULT_FILTERS };
    const q = searchParams.get("q");
    const make = searchParams.get("make");
    const bodyType = searchParams.get("bodyType") as BodyType | null;
    const fuelType = searchParams.get("fuelType") as FuelType | null;
    const maxPrice = searchParams.get("maxPrice");
    const location = searchParams.get("location");

    if (q) initial.query = q;
    if (make) initial.make = make;
    if (bodyType && BODY_TYPES.includes(bodyType)) initial.bodyTypes = [bodyType];
    if (fuelType && FUEL_TYPES.includes(fuelType)) initial.fuelTypes = [fuelType];
    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      initial.maxPrice = Math.min(2500000, Math.max(450000, Number(maxPrice)));
    }
    if (location) initial.location = location;
    return initial;
  });

  const [sortBy, setSortBy] = useState<SortOption>("best");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);

  // Close mobile drawer on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Brief tactile skeleton transition when changing sort
  const handleSortChange = (next: SortOption) => {
    setIsFiltering(true);
    setSortBy(next);
    setTimeout(() => setIsFiltering(false), 180);
  };

  const toggleArrayFilter = <T extends string>(
    key: "bodyTypes" | "transmissions" | "fuelTypes" | "colors",
    value: T
  ) => {
    setFilters((prev) => {
      const list = prev[key] as T[];
      const next = list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value];
      return { ...prev, [key]: next };
    });
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSortBy("best");
    setAiResult(null);
  };

  const handleSaveCurrentSearch = () => {
    const params = new URLSearchParams();
    if (filters.query.trim()) params.set("q", filters.query.trim());
    if (filters.make) params.set("make", filters.make);
    if (filters.bodyTypes[0]) params.set("bodyType", filters.bodyTypes[0]);
    if (filters.fuelTypes[0]) params.set("fuelType", filters.fuelTypes[0]);
    if (filters.maxPrice < DEFAULT_FILTERS.maxPrice) {
      params.set("maxPrice", String(filters.maxPrice));
    }
    if (filters.location) params.set("location", filters.location);

    const label = activeChips.map((c) => c.label).slice(0, 3).join(" · ") || "All Verified Cars";
    saveSearch(label, params.toString());
  };

  const runAiMatch = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) return;
    setAiPrompt(clean);
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/car-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: clean,
          vehicles: publishedListings.map((v) => ({
            id: v.id,
            year: v.year,
            make: v.make,
            model: v.model,
            trim: v.trim,
            bodyType: v.bodyType,
            price: v.price,
            mileage: v.mileage,
            fuelType: v.fuelType,
            transmission: v.transmission,
            location: v.location,
            fuelEconomy: v.fuelEconomy,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiResult(data);
        if (data.filters) {
          setFilters((prev) => ({
            ...DEFAULT_FILTERS,
            maxPrice: data.filters.maxPrice || prev.maxPrice,
            bodyTypes: data.filters.bodyTypes || [],
            fuelTypes: data.filters.fuelTypes || [],
            location: data.filters.location || "",
            make: data.filters.make || "",
          }));
        }
      }
    } finally {
      setAiLoading(false);
    }
  };

  const filteredVehicles = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = publishedListings.filter((v) => {
      if (q) {
        const hay = `${v.year} ${v.make} ${v.model} ${v.trim} ${v.bodyType} ${v.fuelType} ${v.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.make && v.make !== filters.make) return false;
      if (filters.bodyTypes.length > 0 && !filters.bodyTypes.includes(v.bodyType)) {
        return false;
      }
      if (v.year < filters.minYear || v.year > filters.maxYear) return false;
      if (v.price > filters.maxPrice) return false;
      if (v.mileage > filters.maxMileage) return false;
      if (
        filters.transmissions.length > 0 &&
        !filters.transmissions.includes(v.transmission)
      ) {
        return false;
      }
      if (filters.fuelTypes.length > 0 && !filters.fuelTypes.includes(v.fuelType)) {
        return false;
      }
      if (
        filters.colors.length > 0 &&
        !filters.colors.includes(getColorGroup(v.exteriorColor))
      ) {
        return false;
      }
      if (filters.sellerType !== "All" && v.sellerType !== filters.sellerType) {
        return false;
      }
      if (filters.location && v.location !== filters.location) return false;
      if (filters.hub !== "all") {
        const hubObj = PH_HUBS.find((h) => h.id === filters.hub);
        if (hubObj && !hubObj.cities.includes(v.location)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "price-asc":
          return a.price - b.price;
        case "newest":
          return a.listedDaysAgo - b.listedDaysAgo;
        case "mileage-asc":
          return a.mileage - b.mileage;
        case "best":
        default:
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.listedDaysAgo - b.listedDaysAgo;
      }
    });
  }, [filters, sortBy, publishedListings]);

  // Active chips list
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.query) {
      chips.push({
        key: "q",
        label: `"${filters.query}"`,
        onRemove: () => setFilters((p) => ({ ...p, query: "" })),
      });
    }
    if (filters.make) {
      chips.push({
        key: "make",
        label: filters.make,
        onRemove: () => setFilters((p) => ({ ...p, make: "" })),
      });
    }
    filters.bodyTypes.forEach((b) =>
      chips.push({
        key: `body-${b}`,
        label: b,
        onRemove: () => toggleArrayFilter("bodyTypes", b),
      })
    );
    if (filters.maxPrice < DEFAULT_FILTERS.maxPrice) {
      chips.push({
        key: "price",
        label: `Under ${formatPrice(filters.maxPrice)}`,
        onRemove: () => setFilters((p) => ({ ...p, maxPrice: DEFAULT_FILTERS.maxPrice })),
      });
    }
    if (filters.maxMileage < DEFAULT_FILTERS.maxMileage) {
      chips.push({
        key: "mileage",
        label: `Under ${formatMileage(filters.maxMileage)}`,
        onRemove: () => setFilters((p) => ({ ...p, maxMileage: DEFAULT_FILTERS.maxMileage })),
      });
    }
    if (filters.minYear > DEFAULT_FILTERS.minYear || filters.maxYear < DEFAULT_FILTERS.maxYear) {
      chips.push({
        key: "year",
        label: `${filters.minYear}–${filters.maxYear}`,
        onRemove: () =>
          setFilters((p) => ({
            ...p,
            minYear: DEFAULT_FILTERS.minYear,
            maxYear: DEFAULT_FILTERS.maxYear,
          })),
      });
    }
    filters.transmissions.forEach((t) =>
      chips.push({
        key: `trans-${t}`,
        label: t,
        onRemove: () => toggleArrayFilter("transmissions", t),
      })
    );
    filters.fuelTypes.forEach((f) =>
      chips.push({
        key: `fuel-${f}`,
        label: f,
        onRemove: () => toggleArrayFilter("fuelTypes", f),
      })
    );
    filters.colors.forEach((c) =>
      chips.push({
        key: `color-${c}`,
        label: c,
        onRemove: () => toggleArrayFilter("colors", c),
      })
    );
    if (filters.sellerType !== "All") {
      chips.push({
        key: "seller",
        label: `${filters.sellerType} Seller`,
        onRemove: () => setFilters((p) => ({ ...p, sellerType: "All" })),
      });
    }
    if (filters.location) {
      chips.push({
        key: "loc",
        label: filters.location,
        onRemove: () => setFilters((p) => ({ ...p, location: "" })),
      });
    }
    if (filters.hub !== "all") {
      const hubObj = PH_HUBS.find((h) => h.id === filters.hub);
      if (hubObj) {
        chips.push({
          key: "hub",
          label: hubObj.label,
          onRemove: () => setFilters((p) => ({ ...p, hub: "all" })),
        });
      }
    }
    return chips;
  }, [filters]);

  const FilterFormContent = (
    <div className="space-y-6">
      {/* Search */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Search
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={filters.query}
            onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
            placeholder="Make, model, trim..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Make */}
      <div>
        <label
          htmlFor="filter-make"
          className="text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Make
        </label>
        <select
          id="filter-make"
          value={filters.make}
          onChange={(e) => setFilters((p) => ({ ...p, make: e.target.value }))}
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        >
          <option value="">All Makes</option>
          {MAKES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Body Type */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Body Type
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {BODY_TYPES.map((bt) => {
            const active = filters.bodyTypes.includes(bt);
            return (
              <button
                key={bt}
                type="button"
                onClick={() => toggleArrayFilter("bodyTypes", bt)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                )}
              >
                {bt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Max Price Slider */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Max Price
          </span>
          <span className="text-sm font-bold text-slate-900 tabular-nums">
            {filters.maxPrice >= 2500000 ? "Any" : formatPrice(filters.maxPrice)}
          </span>
        </div>
        <div className="mt-3">
          <Slider
            value={[filters.maxPrice]}
            min={450000}
            max={2500000}
            step={50000}
            onValueChange={([val]) => setFilters((p) => ({ ...p, maxPrice: val }))}
            aria-label="Maximum Price"
          />
        </div>
      </div>

      {/* Max Mileage Slider */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Max Mileage
          </span>
          <span className="text-sm font-bold text-slate-900 tabular-nums">
            {filters.maxMileage >= 100000 ? "Any" : formatMileage(filters.maxMileage)}
          </span>
        </div>
        <div className="mt-3">
          <Slider
            value={[filters.maxMileage]}
            min={10000}
            max={100000}
            step={5000}
            onValueChange={([val]) => setFilters((p) => ({ ...p, maxMileage: val }))}
            aria-label="Maximum Mileage"
          />
        </div>
      </div>

      {/* Year Range */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Year Range
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <select
            aria-label="Minimum Year"
            value={filters.minYear}
            onChange={(e) =>
              setFilters((p) => ({ ...p, minYear: Number(e.target.value) }))
            }
            className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 tabular-nums"
          >
            {[2020, 2021, 2022, 2023].map((y) => (
              <option key={y} value={y}>
                From {y}
              </option>
            ))}
          </select>
          <select
            aria-label="Maximum Year"
            value={filters.maxYear}
            onChange={(e) =>
              setFilters((p) => ({ ...p, maxYear: Number(e.target.value) }))
            }
            className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 tabular-nums"
          >
            {[2021, 2022, 2023, 2024].map((y) => (
              <option key={y} value={y}>
                To {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Fuel Type */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Fuel Type
        </p>
        <div className="mt-2.5 space-y-2">
          {FUEL_TYPES.map((fuel) => (
            <label
              key={fuel}
              className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
            >
              <Checkbox
                checked={filters.fuelTypes.includes(fuel)}
                onCheckedChange={() => toggleArrayFilter("fuelTypes", fuel)}
              />
              <span>{fuel}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Transmission */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Transmission
        </p>
        <div className="mt-2.5 space-y-2">
          {TRANSMISSIONS.map((trans) => (
            <label
              key={trans}
              className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
            >
              <Checkbox
                checked={filters.transmissions.includes(trans)}
                onCheckedChange={() => toggleArrayFilter("transmissions", trans)}
              />
              <span>{trans}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Exterior Color */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Exterior Color
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {COLORS.map((color) => {
            const active = filters.colors.includes(color);
            return (
              <button
                key={color}
                type="button"
                onClick={() => toggleArrayFilter("colors", color)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                {color}
              </button>
            );
          })}
        </div>
      </div>

      {/* Seller Type */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Seller Type
        </p>
        <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
          {(["All", "Dealer", "Private"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilters((p) => ({ ...p, sellerType: type }))}
              className={cn(
                "rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer",
                filters.sellerType === type
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div>
        <label
          htmlFor="filter-location"
          className="text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Location
        </label>
        <select
          id="filter-location"
          value={filters.location}
          onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900"
        >
          <option value="">All Locations</option>
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Verified Used Cars
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Showing <strong className="text-slate-900">{filteredVehicles.length}</strong> of{" "}
            {publishedListings.length} inspected vehicles
          </p>
        </div>

        {/* Sort & Mobile Filter Trigger */}
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setMobileDrawerOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeChips.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-[11px] font-bold text-white tabular-nums">
                {activeChips.length}
              </span>
            )}
          </Button>

          <div className="relative flex-1 sm:flex-initial">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Sort vehicles"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm font-semibold text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
            >
              <option value="best">Sort: Best Match</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="newest">Newest Listed</option>
              <option value="mileage-asc">Lowest Mileage</option>
            </select>
          </div>
        </div>
      </div>

      {/* Natural-Language Smart Search */}
      <section
        aria-label="Smart vehicle search"
        className="mt-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAiMatch(aiPrompt);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Describe what you need — e.g. "7-seater diesel under ₱1.3M near Alabang"'
              className="pl-10 rounded-lg"
            />
          </div>
          <Button type="submit" disabled={aiLoading || !aiPrompt.trim()} className="shrink-0">
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Find matches
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-400 mr-1">Examples:</span>
          {[
            "7-seater diesel under ₱1.3M",
            "Coding-exempt hybrid in BGC",
            "Tipid sedan under ₱750k in Las Piñas",
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runAiMatch(preset)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {aiResult && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    Recommended Matches
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {aiResult.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {aiResult.recommendedIds.map((id) => {
                      const car = publishedListings.find((v) => v.id === id);
                      if (!car) return null;
                      return (
                        <Link
                          key={id}
                          href={`/cars/${id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:border-slate-400"
                        >
                          <span>
                            {car.year} {car.make} {car.model}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            {formatPrice(car.price)}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAiResult(null)}
                  aria-label="Dismiss match summary"
                  className="rounded-full p-1 text-slate-400 hover:bg-white hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Quick-Filter Pills + Regional PH Hub Bar */}
      <div className="mt-5 space-y-2.5">
        <div
          aria-label="One-tap quick filters"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <span className="shrink-0 text-xs font-semibold text-slate-500 mr-1">
            Quick:
          </span>
          {[
            {
              label: "Under ₱800k",
              active: filters.maxPrice === 800000,
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  maxPrice: p.maxPrice === 800000 ? DEFAULT_FILTERS.maxPrice : 800000,
                })),
            },
            {
              label: "Diesel",
              active: filters.fuelTypes.includes("Diesel"),
              onClick: () => toggleArrayFilter("fuelTypes", "Diesel"),
            },
            {
              label: "Automatic / CVT",
              active:
                filters.transmissions.includes("Automatic") &&
                filters.transmissions.includes("CVT"),
              onClick: () =>
                setFilters((p) => {
                  const hasBoth =
                    p.transmissions.includes("Automatic") &&
                    p.transmissions.includes("CVT");
                  return {
                    ...p,
                    transmissions: hasBoth ? [] : ["Automatic", "CVT"],
                  };
                }),
            },
            {
              label: "Coding Exempt",
              active: filters.fuelTypes.includes("Hybrid"),
              onClick: () => toggleArrayFilter("fuelTypes", "Hybrid"),
            },
            {
              label: "Under 25,000 km",
              active: filters.maxMileage === 25000,
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  maxMileage:
                    p.maxMileage === 25000 ? DEFAULT_FILTERS.maxMileage : 25000,
                })),
            },
          ].map((pill) => (
            <button
              key={pill.label}
              type="button"
              onClick={pill.onClick}
              className={cn(
                "shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                pill.active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div
          aria-label="Filter by Philippine region hub"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            Hubs:
          </span>
          {PH_HUBS.map((hub) => {
            const active = filters.hub === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() =>
                  setFilters((p) => ({
                    ...p,
                    hub: hub.id,
                    location: "",
                  }))
                }
                className={cn(
                  "shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                {hub.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Filter Chips */}
      <AnimatePresence>
        {activeChips.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            {activeChips.map((chip) => (
              <motion.span
                key={chip.key}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label} filter`}
                  className="rounded-full p-0.5 hover:bg-blue-200/60 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.span>
            ))}
            <button
              type="button"
              onClick={handleSaveCurrentSearch}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:border-slate-900 hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="h-3 w-3" />
              Save search &amp; alerts
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset all
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Layout: Desktop Sticky Sidebar + Multi-Column Grid */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Desktop Sticky Sidebar */}
        <aside
          aria-label="Vehicle filters"
          className="hidden lg:col-span-3 lg:block"
        >
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-slate-700" />
                Filters
              </h2>
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>
            {FilterFormContent}
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {isFiltering ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <VehicleCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <CarFront className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                No cars match your filters
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-500">
                Try widening your price or mileage range, or reset your filters to explore all {VEHICLES.length} inspected vehicles.
              </p>
              <Button onClick={resetFilters} className="mt-6">
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredVehicles.map((vehicle, index) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  showCompareToggle
                  priority={index < 3}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Compare Tray */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-20 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-900 px-4 py-3 text-white shadow-2xl md:bottom-6"
          >
            <div className="flex items-center gap-2.5 text-sm">
              <GitCompareArrows className="h-4 w-4 text-blue-400 shrink-0" />
              <span className="font-semibold tabular-nums">
                {compareIds.length} of 3 cars selected to compare
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 cursor-pointer"
              >
                Clear
              </button>
              <Button asChild size="sm" className="bg-white text-slate-900 hover:bg-slate-100">
                <Link href="/saved">
                  Compare Now
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filter vehicles">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-slate-700" />
                  <h2 className="text-base font-bold text-slate-900">Filter Vehicles</h2>
                </div>
                <div className="flex items-center gap-2">
                  {activeChips.length > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-semibold text-blue-600 px-2 py-1"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close filters"
                    className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">{FilterFormContent}</div>

              <div className="border-t border-slate-200 bg-white p-4 pb-safe">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => setMobileDrawerOpen(false)}
                >
                  Show {filteredVehicles.length} Vehicle
                  {filteredVehicles.length === 1 ? "" : "s"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
