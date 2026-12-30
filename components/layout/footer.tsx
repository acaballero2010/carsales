import Link from "next/link";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white pb-24 pt-14 pb-safe md:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                AutoTrust PH
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600">
              The modern used car marketplace built on 150-point mechanical inspections, upfront market pricing, and zero-pressure financing.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              7-Day Money-Back Guarantee
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Shop Vehicles</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/cars" className="hover:text-blue-600 transition-colors">
                  All Verified Cars
                </Link>
              </li>
              <li>
                <Link href="/cars?bodyType=SUV" className="hover:text-blue-600 transition-colors">
                  SUVs & Crossovers
                </Link>
              </li>
              <li>
                <Link href="/cars?bodyType=Sedan" className="hover:text-blue-600 transition-colors">
                  Sedans & Hybrids
                </Link>
              </li>
              <li>
                <Link href="/cars?bodyType=Pickup" className="hover:text-blue-600 transition-colors">
                  Pickup Trucks
                </Link>
              </li>
              <li>
                <Link href="/cars?fuelType=Hybrid" className="hover:text-blue-600 transition-colors">
                  Coding-Exempt Hybrids
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Marketplace</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/sell" className="hover:text-blue-600 transition-colors">
                  Sell Your Car in Minutes
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-blue-600 transition-colors">
                  Saved Cars & Compare
                </Link>
              </li>
              <li>
                <Link href="/#financing" className="hover:text-blue-600 transition-colors">
                  Payment Calculator
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-blue-600 transition-colors">
                  150-Point Inspection
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Buyer Protection</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>12-Month / 20,000-km Warranty</li>
              <li>100% Flood-Free &amp; Accident-Free Check</li>
              <li>Verified LTO OR/CR &amp; HPG Clearance</li>
              <li>Metro Manila, Cavite &amp; Cebu Delivery</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© 2026 AutoTrust Marketplace Inc. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Accessibility</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
