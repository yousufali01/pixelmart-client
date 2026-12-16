import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The rules that govern buying, selling, and using PixelMart.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      description="These terms form the agreement between you and PixelMart when you browse, buy, or sell on the marketplace. By using PixelMart you agree to everything written here."
      updated="December 1, 2026"
      sections={[
        {
          heading: "1. Accounts",
          paragraphs: [
            "You must be at least 16 years old to create an account. You are responsible for keeping your login credentials secure and for all activity that happens under your account.",
            "Roles — buyer, seller, and admin — determine what you can access. Sellers must complete a store application and receive admin approval before listing products.",
          ],
        },
        {
          heading: "2. Buying & licenses",
          paragraphs: [
            "When you purchase a product you receive a non-exclusive, non-transferable license to use the files according to the license shown on the product page (Personal or Commercial).",
          ],
          bullets: [
            "You may use the assets in unlimited personal or client projects, per the product's license.",
            "You may not resell, redistribute, or re-license the raw files as your own product.",
            "Downloads are delivered through short-lived signed links tied to your verified purchase.",
          ],
        },
        {
          heading: "3. Pricing, refunds & delivery",
          paragraphs: [
            "Prices are shown in USD and charged once — products include updates for the period stated on the listing. Digital delivery is immediate after payment confirmation.",
            "Because digital goods are delivered instantly, refunds are considered case by case within 14 days of purchase. If a product is materially broken or misrepresented, we'll refund it — contact support with your order ID.",
          ],
        },
        {
          heading: "4. Seller obligations",
          paragraphs: [
            "Sellers must own or have the right to sell everything they upload. By listing a product you confirm it does not infringe trademarks, copyrights, or the rights of any third party.",
          ],
          bullets: [
            "Keep 90% of every sale; PixelMart retains a 10% platform fee.",
            "Respond to buyer questions within a reasonable time.",
            "Maintain product quality — repeated low-quality listings may lead to removal.",
            "All listings pass admin review before going live; approvals are not guaranteed.",
          ],
        },
        {
          heading: "5. Prohibited conduct",
          paragraphs: ["The following are grounds for immediate suspension:"],
          bullets: [
            "Uploading malware, or files that are not your own work.",
            "Fraudulent chargebacks or manipulation of reviews and sales.",
            "Harassment of other users or staff.",
            "Attempting to circumvent the platform to complete off-market transactions encouraged through PixelMart.",
          ],
        },
        {
          heading: "6. Intellectual property",
          paragraphs: [
            "The PixelMart name, logo, and site design are our property. Sellers retain ownership of their products; you grant PixelMart a license to host, preview, and market your listings while they remain active.",
          ],
        },
        {
          heading: "7. Limitation of liability",
          paragraphs: [
            "PixelMart is provided “as is”. To the maximum extent permitted by law, we are not liable for indirect or consequential damages arising from your use of the marketplace or the products purchased through it. Our total liability is limited to the amount you paid us in the preceding twelve months.",
          ],
        },
        {
          heading: "8. Termination & changes",
          paragraphs: [
            "You may close your account at any time. We may suspend accounts that violate these terms; serious abuse results in permanent bans. We'll notify you of material changes to these terms at least 14 days before they take effect.",
          ],
        },
      ]}
    />
  );
}
