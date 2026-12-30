"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Car,
  Gauge,
  Camera,
  Banknote,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  X,
  ShieldCheck,
  Bot,
  Loader2,
  CloudCheck,
  AlertCircle,
} from "lucide-react";
import { BODY_TYPES, MAKES, BodyType } from "@/lib/mock-data";
import { cn, formatPrice } from "@/lib/utils";
import { uploadListingPhoto } from "@/lib/firebase-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMarketplace } from "@/components/providers/marketplace-provider";

const STEPS = [
  { id: 1, title: "Vehicle Details", icon: Car },
  { id: 2, title: "Condition", icon: Gauge },
  { id: 3, title: "Photos", icon: Camera },
  { id: 4, title: "Pricing & Contact", icon: Banknote },
];

type ConditionLevel = "Excellent" | "Good" | "Fair";

interface UploadedPhoto {
  id: string;
  url: string;
  name: string;
  persisted?: boolean;
}

const SAMPLE_PHOTOS: UploadedPhoto[] = [
  {
    id: "sample-1",
    url: "https://images.unsplash.com/photo-1581540222194-0def2dda95b8?auto=format&fit=crop&w=800&q=80",
    name: "exterior-front.jpg",
  },
  {
    id: "sample-2",
    url: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80",
    name: "interior-cabin.jpg",
  },
  {
    id: "sample-3",
    url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
    name: "exterior-side.jpg",
  },
];

export function SellWizardClient() {
  const { user, addListing, showToast } = useMarketplace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Step 1
  const [vinOrPlate, setVinOrPlate] = useState("");
  const [year, setYear] = useState("2022");
  const [make, setMake] = useState("Toyota");
  const [model, setModel] = useState("");
  const [trim, setTrim] = useState("");
  const [bodyType, setBodyType] = useState<BodyType>("SUV");

  // Step 2
  const [mileage, setMileage] = useState("28500");
  const [condition, setCondition] = useState<ConditionLevel>("Excellent");
  const [accidents, setAccidents] = useState<"None" | "1+" >("None");
  const [titleStatus, setTitleStatus] = useState<"Clean" | "Lien">("Clean");

  // Step 3
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [aiInspecting, setAiInspecting] = useState(false);
  const [aiPhotoReport, setAiPhotoReport] = useState<{
    qualityScore: number;
    angleChecks: { label: string; status: "ok" | "missing" }[];
    missingTip: string;
    suggestedDescription: string;
    poweredBy: string;
  } | null>(null);

  // Step 4
  const [askingPrice, setAskingPrice] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState(user?.location || "Las Piñas, Metro Manila");
  const [sellerName, setSellerName] = useState(user?.name || "");
  const [sellerEmail, setSellerEmail] = useState(user?.email || "");
  const [sellerPhone, setSellerPhone] = useState(user?.phone || "");

  // Dynamic instant valuation estimate (PHP)
  const valuation = useMemo(() => {
    const yr = Number(year) || 2021;
    const km = Number(mileage) || 35000;
    const bodyBase =
      bodyType === "SUV" || bodyType === "Pickup"
        ? 1250000
        : bodyType === "Van"
        ? 980000
        : 650000;
    const base = bodyBase + (yr - 2020) * 95000 - Math.min(350000, Math.round(km * 3.5));
    const condMult = condition === "Excellent" ? 1.08 : condition === "Good" ? 1.0 : 0.88;
    const accMult = accidents === "None" ? 1.0 : 0.85;
    const center = Math.max(320000, Math.round((base * condMult * accMult) / 5000) * 5000);
    return { low: center - 45000, high: center + 55000, suggested: center };
  }, [year, mileage, condition, accidents, bodyType]);

  const goToStep = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const validFiles = Array.from(fileList)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, Math.max(0, 8 - photos.length));
    if (validFiles.length === 0) return;

    setUploadingPhotos(true);
    try {
      const uploaded = await Promise.all(
        validFiles.map(async (file) => {
          const res = await uploadListingPhoto(file);
          return {
            id: `${Date.now()}-${Math.random()}`,
            url: res.url,
            name: file.name,
            persisted: res.persisted,
          };
        })
      );
      setPhotos((prev) => [...prev, ...uploaded].slice(0, 8));
      const cloudCount = uploaded.filter((u) => u.persisted).length;
      showToast(
        cloudCount > 0
          ? `Uploaded ${cloudCount} photo${cloudCount > 1 ? "s" : ""} to Firebase Storage`
          : `Added ${uploaded.length} photo${uploaded.length > 1 ? "s" : ""}`
      );
    } finally {
      setUploadingPhotos(false);
    }
  };

  const runAiPhotoInspector = async () => {
    if (photos.length === 0) {
      showToast("Add at least 1 photo first to run AI Inspector", "info");
      return;
    }
    setAiInspecting(true);
    try {
      const res = await fetch("/api/ai/inspect-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoNames: photos.map((p) => p.name),
          photoCount: photos.length,
          year,
          make,
          model: model || "Fortuner",
          trim,
          bodyType,
          mileage,
          condition,
          city,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiPhotoReport(data);
        if (data.suggestedDescription && !description.trim()) {
          setDescription(data.suggestedDescription);
        }
        showToast("AI Photo Inspector complete — description drafted!");
      }
    } finally {
      setAiInspecting(false);
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addListing({
      year: Number(year) || 2022,
      make,
      model: model.trim() || "Fortuner",
      trim: trim.trim(),
      bodyType,
      price: Number(askingPrice) || valuation.suggested,
      mileage: Number(mileage) || 28500,
      location: city.trim() || "Las Piñas, Metro Manila",
      vin: vinOrPlate.trim(),
      images: photos.map((p) => p.url),
      sellerName: sellerName.trim() || user?.name || "Private Seller",
      sellerEmail: sellerEmail.trim() || user?.email || "seller@autotrust.ph",
      sellerPhone: sellerPhone.trim() || "+63 917 555 0199",
      accidents: accidents === "None" ? 0 : 1,
      titleStatus: titleStatus === "Clean" ? "Clean LTO OR/CR" : "Bank Encumbered",
      description: description.trim() || undefined,
    });
    setSubmitted(true);
    showToast("Listing submitted! Now visible in My Listings & Admin Queue.");
  };

  const progressPercent = ((step - 1) / (STEPS.length - 1)) * 100;

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg sm:p-10"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Listing Submitted for Verification!
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            We&apos;ve received your{" "}
            <strong className="text-slate-900">
              {year} {make} {model || bodyType}
            </strong>{" "}
            priced at{" "}
            <strong className="text-slate-900 tabular-nums">
              {formatPrice(Number(askingPrice) || valuation.suggested)}
            </strong>
            . An AutoTrust specialist will verify your details and schedule your complimentary 150-point mobile inspection within 24 hours.
          </p>

          <div className="mt-6 grid gap-3 rounded-2xl bg-slate-50 p-4 text-left text-xs text-slate-600 sm:grid-cols-3">
            <div>
              <p className="text-slate-400">Location</p>
              <p className="mt-0.5 font-semibold text-slate-900">{city}</p>
            </div>
            <div>
              <p className="text-slate-400">Est. Market Value</p>
              <p className="mt-0.5 font-semibold text-emerald-700 tabular-nums">
                {formatPrice(valuation.low)} – {formatPrice(valuation.high)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Photos Attached</p>
              <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                {photos.length} photo{photos.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/my-listings">Manage in My Listings</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/cars">Browse Marketplace</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      {/* Header */}
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-2xs">
          <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
          Zero Listing Fees • Verified Buyers Only
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Sell Your Car in Minutes
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Complete 4 quick steps to get an instant valuation and publish your verified listing.
        </p>
      </div>

      {/* Step Progress Bar */}
      <div className="mt-8">
        <div className="relative flex items-center justify-between">
          <div className="absolute left-0 right-0 top-5 h-1 rounded-full bg-slate-200" />
          <motion.div
            className="absolute left-0 top-5 h-1 rounded-full bg-blue-600"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.3 }}
          />

          {STEPS.map((s) => {
            const Icon = s.icon;
            const completed = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => s.id < step && goToStep(s.id)}
                className="relative z-10 flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <span
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors",
                    completed
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : active
                      ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "border-slate-200 bg-white text-slate-400"
                  )}
                >
                  {completed ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-4 w-4" />}
                </span>
                <span
                  className={cn(
                    "hidden text-xs font-semibold sm:block",
                    active ? "text-slate-900" : "text-slate-500"
                  )}
                >
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wizard Card */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Step 1: Vehicle Details &amp; Plate / VIN
                </h2>
                <p className="text-xs text-slate-500">
                  Enter your license plate or 17-character VIN to auto-match factory specs.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  License Plate / Conduction Sticker or VIN (Optional)
                </label>
                <Input
                  value={vinOrPlate}
                  onChange={(e) => setVinOrPlate(e.target.value.toUpperCase())}
                  placeholder="e.g. NGB 4821 or MHFAB8GS0P0841920"
                  className="mt-1.5 font-mono uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Listing Description (Auto-filled if you ran AI Inspector)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe maintenance history, upgrades, and reason for selling..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Year</label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 tabular-nums"
                  >
                    {[2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Make</label>
                  <select
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900"
                  >
                    {MAKES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Body Type</label>
                  <select
                    value={bodyType}
                    onChange={(e) => setBodyType(e.target.value as BodyType)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900"
                  >
                    {BODY_TYPES.map((bt) => (
                      <option key={bt} value={bt}>
                        {bt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Model</label>
                  <Input
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. Vios, Fortuner, Innova"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Trim</label>
                  <Input
                    value={trim}
                    onChange={(e) => setTrim(e.target.value)}
                    placeholder="e.g. 1.3 XLE CVT or 2.8 LTD"
                    className="mt-1.5"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Step 2: Condition &amp; Mileage
                </h2>
                <p className="text-xs text-slate-500">
                  Honest condition details help us generate an accurate market price.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Current Odometer Mileage (km)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={300000}
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  className="mt-1.5 tabular-nums font-semibold"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Overall Condition</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        level: "Excellent",
                        desc: "Like-new paint, spotless interior, zero mechanical issues.",
                      },
                      {
                        level: "Good",
                        desc: "Minor wear consistent with age, well maintained.",
                      },
                      {
                        level: "Fair",
                        desc: "Visible dings or minor service items needed soon.",
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.level}
                      type="button"
                      onClick={() => setCondition(item.level)}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-all cursor-pointer",
                        condition === item.level
                          ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <p className="text-sm font-bold text-slate-900">{item.level}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {item.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-700">Accident History</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(["None", "1+"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAccidents(opt)}
                        className={cn(
                          "rounded-xl border py-2.5 text-xs font-semibold cursor-pointer",
                          accidents === opt
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        {opt === "None" ? "No Accidents" : "1+ Accidents"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700">Title Status</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(["Clean", "Lien"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setTitleStatus(opt)}
                        className={cn(
                          "rounded-xl border py-2.5 text-xs font-semibold cursor-pointer",
                          titleStatus === opt
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        {opt === "Clean" ? "Clean LTO OR/CR in Hand" : "Bank Encumbered / Loan"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Step 3: Upload Vehicle Photos
                  </h2>
                  <p className="text-xs text-slate-500">
                    Listings with 4+ clear daylight photos sell 2.4x faster.
                  </p>
                </div>
                {photos.length === 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPhotos(SAMPLE_PHOTOS);
                      showToast("Loaded 3 sample photos", "info");
                    }}
                  >
                    Use Sample Photos
                  </Button>
                )}
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer",
                  isDragging
                    ? "border-blue-600 bg-blue-50/70"
                    : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-2xs">
                  {uploadingPhotos ? (
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  ) : (
                    <UploadCloud className="h-6 w-6" />
                  )}
                </div>
                <p className="mt-3 text-sm font-bold text-slate-900">
                  {uploadingPhotos
                    ? "Uploading photos to Firebase Storage..."
                    : "Drag & drop photos here, or click to browse"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  JPG, PNG, or WebP • Persisted via Firebase Storage • Up to 8 photos
                </p>
              </div>

              {/* Photo Previews */}
              {photos.length > 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {photos.map((photo, index) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.name}
                          className="h-full w-full object-cover"
                        />
                        {index === 0 && (
                          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-white">
                            Cover
                          </span>
                        )}
                        {photo.persisted && (
                          <span
                            title="Stored in Firebase Storage"
                            className="absolute bottom-1.5 right-1.5 rounded-md bg-emerald-600/90 p-1 text-white"
                          >
                            <CloudCheck className="h-3 w-3" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.id)}
                          aria-label={`Remove ${photo.name}`}
                          className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/80 p-1 text-white opacity-90 hover:bg-red-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* AI Photo Inspector & Auto-Fill Panel */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600">
                          <Bot className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            AI Photo Inspector &amp; Auto-Fill
                          </p>
                          <p className="text-xs text-slate-500">
                            Checks photo angles and drafts your listing description automatically.
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={aiInspecting}
                        onClick={runAiPhotoInspector}
                      >
                        {aiInspecting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Bot className="h-3.5 w-3.5 text-blue-600" />
                        )}
                        {aiInspecting ? "Analyzing..." : "Analyze Photos"}
                      </Button>
                    </div>

                    {aiPhotoReport && (
                      <div className="mt-4 space-y-3 border-t border-slate-200 pt-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-600">
                            Photo Quality Score ({aiPhotoReport.poweredBy})
                          </span>
                          <span className="font-extrabold text-emerald-700 tabular-nums">
                            {aiPhotoReport.qualityScore}/100
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {aiPhotoReport.angleChecks.map((chk) => (
                            <div
                              key={chk.label}
                              className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80"
                            >
                              {chk.status === "ok" ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <AlertCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate text-slate-700">{chk.label}</span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-slate-600">{aiPhotoReport.missingTip}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Step 4: Pricing &amp; Contact Information
                </h2>
                <p className="text-xs text-slate-500">
                  Review your instant market valuation and set your asking price.
                </p>
              </div>

              {/* Instant Valuation Banner */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                      <ShieldCheck className="h-4 w-4" />
                      Instant AutoTrust Market Estimate
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-950 tabular-nums">
                      {formatPrice(valuation.low)} – {formatPrice(valuation.high)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="emerald"
                    onClick={() => setAskingPrice(String(valuation.suggested))}
                  >
                    Use Suggested ({formatPrice(valuation.suggested)})
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Your Asking Price (PHP)
                  </label>
                  <Input
                    required
                    type="number"
                    min={100000}
                    placeholder={String(valuation.suggested)}
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(e.target.value)}
                    className="mt-1.5 tabular-nums font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Vehicle Location (City / Province)
                  </label>
                  <Input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Las Piñas, Metro Manila"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Listing Description (Auto-filled if you ran AI Inspector)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe maintenance history, upgrades, and reason for selling..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Full Name</label>
                  <Input
                    required
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    placeholder="Miguel Santos"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Email</label>
                  <Input
                    required
                    type="email"
                    value={sellerEmail}
                    onChange={(e) => setSellerEmail(e.target.value)}
                    placeholder="miguel@example.ph"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Mobile Number</label>
                  <Input
                    required
                    type="tel"
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    placeholder="+63 917 555 0199"
                    className="mt-1.5 tabular-nums"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
          <Button
            type="button"
            variant="outline"
            disabled={step === 1}
            onClick={() => goToStep(step - 1)}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          {step < 4 ? (
            <Button
              type="button"
              onClick={() => {
                if (step === 1 && !model.trim()) {
                  setModel("Fortuner");
                }
                goToStep(step + 1);
              }}
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" variant="emerald" size="lg">
              <CheckCircle2 className="h-4 w-4" />
              Publish Listing
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
