import type { Metadata } from "next";

import { ComingSoon } from "@/components/marketing/ComingSoon";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <ComingSoon
      title="Login"
      phase="Phase 3 (Auth)"
      description="Email/password sign-in, demo account quick-fill, and role-based redirects to the Buyer, Seller, and Admin dashboards arrive with the authentication milestone."
    />
  );
}
