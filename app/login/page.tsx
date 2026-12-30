import { Metadata } from "next";
import { LoginClient } from "@/components/auth/login-client";

export const metadata: Metadata = {
  title: "Sign In | AutoTrust PH",
  description:
    "Sign in to manage your car listings, track verification status, or access the AutoTrust PH admin dashboard.",
};

export default function LoginPage() {
  return <LoginClient />;
}
