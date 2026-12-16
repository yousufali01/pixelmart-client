import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PixelMart collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="This policy explains what information PixelMart collects, how we use it, and the rights you have over your data. We keep collection minimal and never sell your personal information."
      updated="December 1, 2026"
      sections={[
        {
          heading: "Information we collect",
          paragraphs: [
            "We collect information you provide directly — your name, email address, store details, and the content of messages you send us — plus information generated as you use the marketplace.",
          ],
          bullets: [
            "Account data: name, email, password (stored hashed), and role (buyer, seller, or admin).",
            "Transaction data: orders, products purchased, and payout records. Payment card details are handled entirely by Stripe and never touch our servers.",
            "Usage data: pages visited, searches, and referral source, collected to improve discovery and performance.",
            "Device data: browser type, approximate location, and IP address used for fraud prevention.",
          ],
        },
        {
          heading: "How we use your information",
          paragraphs: [
            "We use your data to operate the marketplace: processing orders, delivering signed download links, paying creators, and providing support.",
          ],
          bullets: [
            "Fulfill orders and generate short-lived, signed download links.",
            "Send transactional email — receipts, payout notices, and admin decisions on your store.",
            "Review seller applications and moderate listings for quality and safety.",
            "Detect fraud, abuse, and policy violations.",
            "Improve the product with aggregated, non-identifying analytics.",
          ],
        },
        {
          heading: "Payments & security",
          paragraphs: [
            "All payments are processed by Stripe over encrypted connections. PixelMart never stores full card numbers or CVC codes.",
            "Files are delivered exclusively through signed URLs that expire within minutes, so a leaked link is useless shortly after generation. Access is tied to verified purchases and can be revoked on refund.",
          ],
        },
        {
          heading: "Sharing & disclosure",
          paragraphs: [
            "We never sell your personal information. We share limited data only where necessary:",
          ],
          bullets: [
            "Stripe — for payment processing and fraud checks.",
            "Sellers — your name and email when you purchase their product, for receipt and support purposes.",
            "Legal authorities — only when required by valid legal process.",
            "Service providers who help us host email, analytics, or storage, bound by confidentiality obligations.",
          ],
        },
        {
          heading: "Your rights",
          paragraphs: [
            "You can request a copy of your data, correct inaccurate information, or ask us to delete your account at any time by emailing support@pixelmart.dev. We respond within 30 days.",
            "Where you have given consent (for example, optional marketing email), you can withdraw it with one click from any message.",
          ],
        },
        {
          heading: "Cookies",
          paragraphs: [
            "We use strictly necessary cookies to keep you signed in and remember your theme preference. Optional analytics cookies are only enabled with your consent. You can clear cookies at any time from your browser settings.",
          ],
        },
        {
          heading: "Children & changes",
          paragraphs: [
            "PixelMart is not directed at children under 16. We may update this policy from time to time; material changes will be announced by email or a prominent notice on the site before they take effect.",
          ],
        },
      ]}
    />
  );
}
