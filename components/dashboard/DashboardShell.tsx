"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  BadgePercent,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  Download,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  PackagePlus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  UserCircle,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { signOut, type UserRole } from "@/lib/auth-client";
import {
  ADMIN_SECTIONS,
  BUYER_SECTIONS,
  DASHBOARD_NAV_EVENT,
  SELLER_SECTIONS,
  isTabPath,
  type SectionMap,
} from "@/lib/dashboard-sections";
import { cn } from "@/lib/utils";
import { useToast } from "@/providers/ToastProvider";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface RoleNav {
  base: string;
  sections: SectionMap;
  title: string;
  groups: NavGroup[];
}

const NAV: Record<UserRole, RoleNav> = {
  BUYER: {
    base: "/dashboard/buyer",
    sections: BUYER_SECTIONS,
    title: "Buyer",
    groups: [
      { label: "Overview", items: [{ href: "/dashboard/buyer", label: "Dashboard", icon: LayoutDashboard }] },
      {
        label: "Library",
        items: [
          { href: "/dashboard/buyer/purchases", label: "My Purchases", icon: ShoppingBag },
          { href: "/dashboard/buyer/downloads", label: "Downloads", icon: Download },
          { href: "/dashboard/buyer/reviews", label: "My Reviews", icon: Star },
        ],
      },
      { label: "Account", items: [{ href: "/dashboard/buyer/profile", label: "Profile", icon: UserCircle }] },
    ],
  },
  SELLER: {
    base: "/dashboard/seller",
    sections: SELLER_SECTIONS,
    title: "Seller",
    groups: [
      { label: "Overview", items: [{ href: "/dashboard/seller", label: "Dashboard", icon: LayoutDashboard }] },
      {
        label: "Catalogue",
        items: [
          { href: "/dashboard/seller/products", label: "My Products", icon: Package },
          { href: "/dashboard/seller/products/add", label: "Add Product", icon: PackagePlus },
        ],
      },
      {
        label: "Business",
        items: [
          { href: "/dashboard/seller/sales", label: "Sales", icon: Receipt },
          { href: "/dashboard/seller/earnings", label: "Earnings", icon: Wallet },
          { href: "/dashboard/seller/reviews", label: "Reviews", icon: Star },
        ],
      },
      { label: "Account", items: [{ href: "/dashboard/seller/profile", label: "Store Profile", icon: Store }] },
    ],
  },
  ADMIN: {
    base: "/dashboard/admin",
    sections: ADMIN_SECTIONS,
    title: "Admin",
    groups: [
      { label: "Overview", items: [{ href: "/dashboard/admin", label: "Dashboard", icon: LayoutDashboard }] },
      {
        label: "Management",
        items: [
          { href: "/dashboard/admin/users", label: "Users", icon: Users },
          { href: "/dashboard/admin/sellers", label: "Seller Applications", icon: Store },
          { href: "/dashboard/admin/products", label: "Product Moderation", icon: ShieldCheck },
          { href: "/dashboard/admin/reviews", label: "Reviews", icon: MessageSquareText },
        ],
      },
      {
        label: "Commerce",
        items: [
          { href: "/dashboard/admin/orders", label: "Orders", icon: ArrowLeftRight },
          { href: "/dashboard/admin/payments", label: "Payments", icon: CreditCard },
          { href: "/dashboard/admin/commission", label: "Commission", icon: BadgePercent },
        ],
      },
    ],
  },
};

export interface ShellUser {
  name: string;
  email: string;
  image?: string | null;
}

const COLLAPSE_KEY = "pixelmart:sidebar-collapsed";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "PM"
  );
}

export function DashboardShell({
  role,
  user,
  children,
}: {
  role: UserRole;
  user: ShellUser;
  children: React.ReactNode;
}) {
  const nav = NAV[role];
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      window.localStorage.setItem(COLLAPSE_KEY, prev ? "0" : "1");
      return !prev;
    });
  };

  return (
    <div className="min-h-screen bg-muted/30 lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-r border-border/70 bg-card transition-[width] duration-300 lg:flex lg:flex-col",
          collapsed ? "w-[84px]" : "w-[272px]"
        )}
      >
        <SidebarContent
          nav={nav}
          user={user}
          pathname={pathname}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
        />
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-border/70 bg-card/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/70 text-foreground hover:bg-accent"
          aria-label="Open dashboard menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo className="[&_img]:h-8 sm:[&_img]:h-8" />
        <ThemeToggle />
      </div>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-[290px] flex-col p-0 sm:max-w-[290px]">
          <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
          <SidebarContent
            nav={nav}
            user={user}
            pathname={pathname}
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <main className="min-w-0 flex-1">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}

function SidebarContent({
  nav,
  user,
  pathname,
  collapsed,
  onToggleCollapsed,
  onNavigate,
}: {
  nav: RoleNav;
  user: ShellUser;
  pathname: string;
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [signingOut, setSigningOut] = React.useState(false);

  const isActive = (href: string) =>
    href === nav.base ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  // "My Products" must not stay lit on the separate Add Product page.
  const activeHref = nav.groups
    .flatMap((g) => g.items)
    .filter((item) => isActive(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    onNavigate?.();
    // Switch tabs in place when both routes are rendered by the mounted client.
    if (
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      event.button === 0 &&
      isTabPath(nav.base, nav.sections, pathname) &&
      isTabPath(nav.base, nav.sections, href)
    ) {
      event.preventDefault();
      if (pathname !== href) window.history.pushState(null, "", href);
      window.dispatchEvent(new Event(DASHBOARD_NAV_EVENT));
      window.scrollTo({ top: 0 });
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Signed out successfully", "You have been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Logout failed", "Please try again.");
      setSigningOut(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand */}
      <div className={cn("flex items-center gap-2 px-5 pb-4 pt-6", collapsed && "justify-center px-3")}>
        {collapsed ? (
          <Logo markOnly markClassName="h-10 w-10" />
        ) : (
          <div className="min-w-0">
            <Logo className="[&_img]:h-10 sm:[&_img]:h-11" />
            <p className="mt-1 pl-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {nav.title} workspace
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Dashboard" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {nav.groups.map((group) => (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-8 bg-border" aria-hidden />
            ) : (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = href === activeHref;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={(e) => handleClick(e, href)}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? label : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        collapsed && "justify-center px-0",
                        active
                          ? "text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="dashboard-nav-active"
                          className="absolute inset-0 rounded-xl bg-primary/10 ring-1 ring-primary/15"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      )}
                      {active && !collapsed && (
                        <span className="absolute left-0 top-2 h-[calc(100%-16px)] w-1 rounded-r-full bg-primary" aria-hidden />
                      )}
                      <Icon
                        className={cn(
                          "relative h-[18px] w-[18px] shrink-0 transition-colors",
                          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                        )}
                      />
                      {!collapsed && <span className="relative truncate">{label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer: marketplace link, theme, collapse, user */}
      <div className="space-y-3 border-t border-border/70 p-3">
        <div className={cn("flex items-center gap-2", collapsed ? "flex-col" : "justify-between")}>
          <Link
            href="/"
            onClick={() => onNavigate?.()}
            title="Back to marketplace"
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              collapsed && "px-2"
            )}
          >
            <Store className="h-4 w-4" />
            {!collapsed && "Marketplace"}
          </Link>
          <div className={cn("flex items-center gap-1", collapsed && "flex-col")}>
            <ThemeToggle />
            {onToggleCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapsed}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>

        <div
          className={cn(
            "flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/40 p-2.5",
            collapsed && "flex-col p-2"
          )}
        >
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
          ) : (
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[hsl(var(--mint-strong))] font-display text-sm font-bold text-white">
              {initials(user.name || user.email)}
            </span>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name || "PixelMart user"}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
