import type { Category } from "@/lib/types";

export const SITE = {
  name: "PixelMart",
  tagline: "Curated Digital Assets for Modern Builders",
  description:
    "Curated multi-vendor digital marketplace for UI kits, templates, code assets, and creative resources.",
  email: "support@pixelmart.dev",
  location: "Dhaka, Bangladesh",
  year: 2026,
} as const;

export const NAV_LINKS = [
  { href: "/explore", label: "Explore Products" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
] as const;

export const HERO_CHIPS = [
  "UI Kits & Figma",
  "Design systems",
  "Code Templates",
  "Next.js & SaaS",
  "3D & Icons",
  "Ready to export",
] as const;

export const CATEGORIES: Category[] = [
  {
    id: "ui-kits",
    name: "UI Kits & Figma",
    description: "Production-ready Figma files, dashboards, and mobile kits.",
    icon: "layout",
  },
  {
    id: "design-systems",
    name: "Design Systems",
    description: "Tokens, components, and documentation to scale your product.",
    icon: "palette",
  },
  {
    id: "code-templates",
    name: "Code Templates",
    description: "Boilerplates and starter repos in React, Vue, and more.",
    icon: "code",
  },
  {
    id: "nextjs-saas",
    name: "Next.js & SaaS",
    description: "Full-stack SaaS starters with auth, billing, and SEO.",
    icon: "rocket",
  },
  {
    id: "3d-icons",
    name: "3D & Icons",
    description: "Rendered 3D scenes, icon packs, and illustration assets.",
    icon: "box",
  },
  {
    id: "illustrations",
    name: "Illustrations",
    description: "Gradient scenes, characters, and spot art, ready to export.",
    icon: "sparkles",
  },
];


export const WHY_PIXELMART = [
  {
    icon: "shield",
    title: "Verified Quality & Security",
    text: "Every product is reviewed by admins before publishing, with secure Stripe checkout and buyer protection on every order.",
  },
  {
    icon: "download",
    title: "Protected Instant Downloads",
    text: "Short-lived signed download links ensure only verified buyers can access your digital files — no shared URLs, no leaks.",
  },
  {
    icon: "coins",
    title: "90% Creator Revenue Share",
    text: "Creators keep 90% of every sale with transparent analytics and real-time earnings you can actually read.",
  },
] as const;
