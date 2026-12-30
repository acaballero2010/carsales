import { Metadata } from "next";
import { SellWizardClient } from "@/components/sell/sell-wizard-client";

export const metadata: Metadata = {
  title: "Sell Your Car in Minutes | AutoTrust",
  description:
    "Get an instant valuation and list your car to verified buyers with our 4-step guided selling flow.",
};

export default function SellPage() {
  return <SellWizardClient />;
}
