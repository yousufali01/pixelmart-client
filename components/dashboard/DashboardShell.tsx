"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BadgePercent,
  BarChart3,
  Bell,
  CheckSquare,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CircleHelp,
  ClipboardCheck,
  CreditCard,
  Download,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  PackagePlus,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Store,
  UserCircle,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { NotificationList, useDashboardNotifications } from "@/components/dashboard/Notifications";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

/* Every item maps to a working route (see lib/dashboard-sections.ts). */
const NAV: Record<UserRole, RoleNav> = {
  BUYER: {
    base: "/dashboard/buyer",
    sections: BUYER_SECTIONS,
    title: "Buyer",
    groups: [
      { label: "Main", items: [{ href: "/dashboard/buyer", label: "Dashboard", icon: LayoutDashboard }] },
      {
        label: "Library",
        items: [
          { href: "/dashboard/buyer/purchases", label: "My Purchases", icon: ShoppingBag },
          { href: "/dashboard/buyer/downloads", label: "Downloads", icon: Download },
          { href: "/dashboard/buyer/reviews", label: "My Reviews", icon: Star },
        ],
      },
      {
        label: "Account",
        items: [
          { href: "/dashboard/buyer/notifications", label: "Notifications", icon: Bell },
          { href: "/dashboard/buyer/profile", label: "Profile", icon: UserCircle },
          { href: "/dashboard/buyer/settings", label: "Settings", icon: Settings },
        ],
      },
    ],
  },
  SELLER: {
    base: "/dashboard/seller",
    sections: SELLER_SECTIONS,
    title: "Seller",
    groups: [
      { label: "Main", items: [{ href: "/dashboard/seller", label: "Dashboard", icon: LayoutDashboard }] },
      {
        label: "Catalogue",
        items: [
          { href: "/dashboard/seller/products", label: "My Products", icon: Package },
          { href: "/dashboard/seller/products/add", label: "Add New Product", icon: PackagePlus },
          { href: "/dashboard/seller/status", label: "Product Status", icon: ClipboardCheck },
        ],
      },
      {
        label: "Business",
        items: [
          { href: "/dashboard/seller/sales", label: "My Sales", icon: Receipt },
          { href: "/dashboard/seller/earnings", label: "Earnings", icon: Wallet },
          { href: "/dashboard/seller/reviews", label: "Reviews & Ratings", icon: Star },
          { href: "/dashboard/seller/analytics", label: "Analytics", icon: BarChart3 },
        ],
      },
      {
        label: "Account",
        items: [
          { href: "/dashboard/seller/notifications", label: "Notifications", icon: Bell },
          { href: "/dashboard/seller/profile", label: "Store Profile", icon: Store },
          { href: "/dashboard/seller/settings", label: "Settings", icon: Settings },
        ],
      },
    ],
  },
  ADMIN: {
    base: "/dashboard/admin",
    sections: ADMIN_SECTIONS,
    title: "Admin",
    groups: [
      { label: "Main", items: [{ href: "/dashboard/admin", label: "Dashboard", icon: LayoutDashboard }] },
      {
        label: "People",
        items: [
          { href: "/dashboard/admin/users", label: "All Users", icon: Users },
          { href: "/dashboard/admin/buyers", label: "Buyers", icon: UserRound },
          { href: "/dashboard/admin/seller-accounts", label: "Sellers", icon: Store },
          { href: "/dashboard/admin/sellers", label: "Seller Applications", icon: ClipboardCheck },
        ],
      },
      {
        label: "Catalogue",
        items: [
          { href: "/dashboard/admin/products", label: "Products", icon: Package },
          { href: "/dashboard/admin/approvals", label: "Product Approvals", icon: CheckSquare },
          { href: "/dashboard/admin/reviews", label: "Reviews & Ratings", icon: MessageSquareText },
        ],
      },
      {
        label: "Commerce",
        items: [
          { href: "/dashboard/admin/orders", label: "Orders", icon: ArrowLeftRight },
          { href: "/dashboard/admin/payments", label: "Payments", icon: CreditCard },
          { href: "/dashboard/admin/commission", label: "Commission", icon: BadgePercent },
          { href: "/dashboard/admin/analytics", label: "Reports & Analytics", icon: BarChart3 },
        ],
      },
      {
        label: "Account",
        items: [
          { href: "/dashboard/admin/notifications", label: "Notifications", icon: Bell },
          { href: "/dashboard/admin/profile", label: "Profile", icon: UserCircle },
          { href: "/dashboard/admin/settings", label: "Settings", icon: Settings },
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

function Avatar({ user, className }: { user: ShellUser; className?: string }) {
  return user.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.image} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#9b87ff] font-display text-xs font-bold text-white",
        className
      )}
    >
      {initials(user.name || user.email)}
    </span>
  );
}

/** Navigate inside the dashboard: switch tabs in place when the mounted client renders both routes. */
function useDashboardNavigate(nav: RoleNav) {
  const router = useRouter();
  const pathname = usePathname();
  return React.useCallback(
    (href: string, event?: React.MouseEvent) => {
      if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)) return;
      if (isTabPath(nav.base, nav.sections, pathname) && isTabPath(nav.base, nav.sections, href)) {
        event?.preventDefault();
        if (pathname !== href) window.history.pushState(null, "", href);
        window.dispatchEvent(new Event(DASHBOARD_NAV_EVENT));
        window.scrollTo({ top: 0 });
        return;
      }
      if (!event) router.push(href);
    },
    [nav, pathname, router]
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
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const notifications = useDashboardNotifications(role);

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
    <div className="min-h-screen bg-slate-50 dark:bg-background lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-r border-border/70 bg-card transition-[width] duration-300 lg:flex lg:flex-col",
          collapsed ? "w-[84px]" : "w-[264px]"
        )}
      >
        <SidebarContent nav={nav} pathname={pathname} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-[280px] flex-col p-0 sm:max-w-[280px]">
          <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
          <SidebarContent nav={nav} pathname={pathname} collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar nav={nav} role={role} user={user} notifications={notifications} onOpenMenu={() => setMobileOpen(true)} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  nav,
  pathname,
  collapsed,
  onToggleCollapsed,
  onNavigate,
}: {
  nav: RoleNav;
  pathname: string;
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}) {
  const navigate = useDashboardNavigate(nav);
  const isActive = (href: string) =>
    href === nav.base ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  // The most specific match wins ("Add New Product" over "My Products").
  const activeHref = nav.groups
    .flatMap((g) => g.items)
    .filter((item) => isActive(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-[72px] shrink-0 items-center justify-between gap-2 border-b border-border/70 px-5", collapsed && "justify-center px-2")}>
        {collapsed ? <Logo markOnly markClassName="h-10 w-10" /> : <Logo className="[&_img]:h-10 sm:[&_img]:h-10" />}
        {onToggleCollapsed && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Collapse sidebar"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav aria-label="Dashboard" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {nav.groups.map((group) => (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-8 bg-border" aria-hidden />
            ) : (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">{group.label}</p>
            )}
            <ul className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = href === activeHref;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={(e) => {
                        onNavigate?.();
                        navigate(href, e);
                      }}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? label : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        collapsed && "justify-center px-0",
                        active
                          ? "bg-gradient-to-r from-primary to-[#8b74ff] text-white shadow-[0_8px_20px_-8px_rgba(112,87,255,0.7)]"
                          : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-[18px] w-[18px] shrink-0 transition-colors",
                          active ? "text-white" : "text-muted-foreground group-hover:text-primary"
                        )}
                      />
                      {!collapsed && <span className="truncate">{label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-border/70 p-3">
        <Link
          href="/"
          onClick={() => onNavigate?.()}
          title="Back to marketplace"
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground",
            collapsed && "justify-center px-0"
          )}
        >
          <Store className="h-[18px] w-[18px]" />
          {!collapsed && "Back to Marketplace"}
        </Link>
        {onToggleCollapsed && collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex w-full items-center justify-center rounded-xl py-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Expand sidebar"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function TopBar({
  nav,
  role,
  user,
  notifications,
  onOpenMenu,
}: {
  nav: RoleNav;
  role: UserRole;
  user: ShellUser;
  notifications: ReturnType<typeof useDashboardNotifications>;
  onOpenMenu: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const navigate = useDashboardNavigate(nav);
  const [signingOut, setSigningOut] = React.useState(false);
  const roleLabel = nav.title;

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
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center gap-3 border-b border-border/70 bg-card/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/70 text-foreground hover:bg-accent lg:hidden"
        aria-label="Open dashboard menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <DashboardSearch nav={nav} />

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <Link
          href="/contact"
          className="hidden h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
          aria-label="Help & support"
          title="Help & support"
        >
          <CircleHelp className="h-5 w-5" />
        </Link>
        <ThemeToggle />

        <DropdownMenu onOpenChange={(open) => !open && notifications.markSeen()}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label={`Notifications${notifications.unread ? `, ${notifications.unread} unread` : ""}`}
            >
              <Bell className="h-5 w-5" />
              {notifications.unread > 0 && (
                <span className="absolute right-1.5 top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-card">
                  {notifications.unread > 9 ? "9+" : notifications.unread}
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[340px] p-2">
            <div className="flex items-center justify-between px-2 pb-2 pt-1">
              <p className="text-sm font-semibold">Notifications</p>
              <span className="text-xs text-muted-foreground">{notifications.unread} unread</span>
            </div>
            <NotificationList
              compact
              items={notifications.items}
              loading={notifications.loading}
              error={notifications.error}
              isUnread={notifications.isUnread}
              onRetry={() => void notifications.reload()}
            />
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="justify-center font-medium text-primary"
              onSelect={() => navigate(`${nav.base}/notifications`)}
            >
              View all notifications
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ml-1 flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-accent"
              aria-label="Account menu"
            >
              <Avatar user={user} className="h-9 w-9" />
              <span className="hidden min-w-0 text-left md:block">
                <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight">{user.name || user.email}</span>
                <span className="block text-xs text-muted-foreground">{roleLabel}</span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-muted-foreground md:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal normal-case tracking-normal text-foreground">
              <p className="truncate text-sm font-semibold">{user.name || "PixelMart user"}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate(`${nav.base}/profile`)}>
              <UserCircle className="h-4 w-4" />
              {role === "SELLER" ? "Store Profile" : "Profile"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate(`${nav.base}/settings`)}>
              <Settings className="h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/contact")}>
              <LifeBuoy className="h-4 w-4" />
              Help & Support
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signingOut}
              onSelect={() => void handleSignOut()}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

/** Jump to a dashboard page, or search the marketplace catalogue. */
function DashboardSearch({ nav }: { nav: RoleNav }) {
  const router = useRouter();
  const navigate = useDashboardNavigate(nav);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [highlight, setHighlight] = React.useState(0);
  const boxRef = React.useRef<HTMLDivElement>(null);

  const pages = nav.groups.flatMap((g) => g.items);
  const q = query.trim().toLowerCase();
  const matches = q ? pages.filter((p) => p.label.toLowerCase().includes(q)).slice(0, 6) : [];
  const options: { key: string; label: string; icon: LucideIcon; run: () => void }[] = [
    ...matches.map((p) => ({ key: p.href, label: p.label, icon: p.icon, run: () => navigate(p.href) })),
    ...(q
      ? [
          {
            key: "catalogue",
            label: `Search marketplace for “${query.trim()}”`,
            icon: Search,
            run: () => router.push(`/explore?q=${encodeURIComponent(query.trim())}`),
          },
        ]
      : []),
  ];

  React.useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = (i: number) => {
    const opt = options[i];
    if (!opt) return;
    opt.run();
    setQuery("");
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setHighlight(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) => Math.min(options.length - 1, h + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(0, h - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            choose(highlight);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder="Search pages or products…"
        aria-label="Search dashboard pages or marketplace products"
        role="combobox"
        aria-expanded={open && options.length > 0}
        aria-controls="dashboard-search-results"
        className="h-10 w-full rounded-xl border border-border/70 bg-slate-50 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40 focus:bg-card focus:ring-2 focus:ring-primary/15 dark:bg-muted/40"
      />
      {open && options.length > 0 && (
        <ul
          id="dashboard-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-12 z-40 overflow-hidden rounded-xl border border-border/70 bg-popover p-1.5 shadow-lg"
        >
          {options.map((opt, i) => {
            const Icon = opt.icon;
            return (
              <li key={opt.key} role="option" aria-selected={i === highlight}>
                <button
                  type="button"
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => choose(i)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm",
                    i === highlight ? "bg-primary/10 text-primary" : "text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{opt.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
