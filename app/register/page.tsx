import type { Metadata } from "next";

import { ComingSoon } from "@/components/marketing/ComingSoon";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <ComingSoon
      title="Create your account"
      phase="Phase 3 (Auth)"
      description="Two-step registration with role selection (Buyer or Seller), password strength guidance, and automatic redirect to your dashboard ships in the authentication milestone."
    />
  );
}
