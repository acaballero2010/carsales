import { Metadata } from "next";
import { MyListingsClient } from "@/components/listings/my-listings-client";

export const metadata: Metadata = {
  title: "My Listings | AutoTrust PH",
  description:
    "Manage your submitted used car listings, edit pricing, and track verification status on AutoTrust PH.",
};

export default function MyListingsPage() {
  return <MyListingsClient />;
}
