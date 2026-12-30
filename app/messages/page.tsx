import { Metadata } from "next";
import { MessagesClient } from "@/components/messages/messages-client";

export const metadata: Metadata = {
  title: "Messages",
  description:
    "Direct two-way buyer and seller messaging for test drives, offers, and vehicle inquiries on AutoTrust PH.",
};

export default function MessagesPage() {
  return <MessagesClient />;
}
