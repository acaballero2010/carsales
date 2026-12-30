import { Metadata } from "next";
import { SavedClient } from "@/components/saved/saved-client";

export const metadata: Metadata = {
  title: "Saved Cars & Side-by-Side Comparison | AutoTrust",
  description:
    "Review your favorited used cars and compare specs, pricing, and inspection scores side-by-side.",
};

export default function SavedPage() {
  return <SavedClient />;
}
