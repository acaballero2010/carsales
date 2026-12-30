import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { MarketplaceProvider } from "@/components/providers/marketplace-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    "https://autotrust-ph--autotrust-ph-carsales.asia-east1.hosted.app"
  ),
  title: {
    default: "AutoTrust PH — Verified Used Car Marketplace",
    template: "%s | AutoTrust PH",
  },
  description:
    "Shop 150-point inspected, flood-free used cars in the Philippines with transparent PHP pricing, instant monthly payment calculators, and verified sellers.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_PH",
    siteName: "AutoTrust PH",
    title: "AutoTrust PH — Verified Used Car Marketplace",
    description:
      "150-point inspected, flood-free used cars across Metro Manila, Cavite, and Cebu with transparent PHP pricing.",
  },
  twitter: {
    card: "summary_large_image",
    title: "AutoTrust PH — Verified Used Car Marketplace",
    description:
      "Shop 150-point inspected, flood-free used cars in the Philippines with transparent PHP pricing.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AutoTrust PH",
  },
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] selection:bg-blue-100 selection:text-blue-900">
        <MarketplaceProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
        </MarketplaceProvider>
      </body>
    </html>
  );
}
