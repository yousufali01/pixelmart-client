import {
  Box,
  Code2,
  Coins,
  Download,
  LayoutDashboard,
  Palette,
  Rocket,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  layout: LayoutDashboard,
  palette: Palette,
  code: Code2,
  rocket: Rocket,
  box: Box,
  sparkles: Sparkles,
  shield: ShieldCheck,
  download: Download,
  coins: Coins,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon className={className} aria-hidden />;
}
