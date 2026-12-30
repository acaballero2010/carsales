import Link from "next/link";
import { CarFront, ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-xs">
        <CarFront className="h-8 w-8" />
      </div>
      <p className="mt-5 text-xs font-bold uppercase tracking-wider text-blue-600">
        404 • Page Not Found
      </p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        We couldn&apos;t find that page or vehicle
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
        The listing may have been sold, removed, or the link might be outdated. Explore our latest 150-point inspected vehicles across the Philippines.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/cars">
            <Search className="h-4 w-4" />
            Browse Verified Cars
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
