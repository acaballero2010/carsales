import { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";

export const metadata: Metadata = {
  title: "Admin Listings Manager | AutoTrust PH",
  description:
    "Platform administration portal for approving, verifying, featuring, and managing AutoTrust PH vehicle listings.",
};

export default function AdminPage() {
  return <AdminDashboardClient />;
}
