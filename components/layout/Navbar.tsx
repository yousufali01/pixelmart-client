"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  Zap,
} from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { useCartDrawer } from "@/components/cart/CartProvider";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getDashboardPath,
  normalizeRole,
  signOut,
  useSession,
  type AuthUser,
} from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useCart } from "@/lib/cart";
import { useToast } from "@/providers/ToastProvider";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore Products" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

const ROLE_BADGE: Record<"BUYER" | "SELLER" | "ADMIN", "violet" | "mint" | "navy"> = {
  BUYER: "violet",
  SELLER: "mint",
  ADMIN: "navy",
};

const DEMO_ACCOUNTS = [
  { role: "Buyer", email: "buyer@pixelmart.dev", href: "/login?demo=buyer" },
  { role: "Seller", email: "seller@pixelmart.dev", href: "/login?demo=seller" },
];

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || "PM";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { count } = useCart();
  const { openCart } = useCartDrawer();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const { data: session, isPending } = useSession();
  const user = (session?.user as AuthUser | undefined) ?? null;
  const role = normalizeRole(user?.role);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setOpen(false);
      toast.success("Signed out successfully", "You have been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Logout failed", "Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  const roleNavItems = React.useMemo(() => {
    if (!user) return [];
    if (role === "ADMIN") {
      return [
        { href: "/dashboard/admin", label: "Admin Dashboard", icon: ShieldCheck },
        { href: "/dashboard/seller", label: "Seller Dashboard", icon: Store },
        { href: "/dashboard/buyer", label: "Buyer Dashboard", icon: User },
      ];
    }
    if (role === "SELLER") {
      return [
        { href: "/dashboard/seller", label: "Seller Dashboard", icon: Store },
        { href: "/dashboard/buyer", label: "Buyer Library", icon: User },
      ];
    }
    return [{ href: "/dashboard/buyer", label: "Buyer Dashboard", icon: LayoutDashboard }];
  }, [user, role]);

  const cartButton = (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={openCart}
      aria-label={`Open cart${count > 0 ? ` (${count} item${count === 1 ? "" : "s"})` : ""}`}
      className="relative rounded-full"
    >
      <ShoppingBag className="h-4 w-4" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground shadow-sm">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/80 shadow-[0_1px_0_0_hsl(var(--border)/0.35)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:gap-4">
        {/* Brand */}
        <Logo className="shrink-0 transition-transform duration-200 hover:scale-[1.02]" priority />

        {/* Desktop nav */}
        <nav aria-label="Main" className="hidden items-center gap-0.5 rounded-full border border-border/60 bg-card/50 p-1 xl:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "relative whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-medium transition-colors duration-200 xl:px-3.5",
                isActive(link.href)
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive(link.href) && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 -z-10 rounded-full bg-primary/10"
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                />
              )}
              <span className="relative">{link.label}</span>
            </Link>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 xl:flex">
          {(!user || role === "BUYER") && (
            <Button asChild variant="outline-brand" size="sm">
              <Link href="/become-seller">
                <Zap className="h-3.5 w-3.5" />
                Become a Seller
              </Link>
            </Button>
          )}

          {!user && !isPending && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="text-muted-foreground">
                  Demo Accounts
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Quick sign-in</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {DEMO_ACCOUNTS.map((account) => (
                  <DropdownMenuItem key={account.role} asChild>
                    <Link href={account.href} className="flex-col items-start gap-0.5">
                      <span className="font-medium">{account.role}</span>
                      <span className="text-xs text-muted-foreground">{account.email}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <ThemeToggle />
          {cartButton}

          {isPending ? (
            <div className="h-9 w-40 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full">
                <Link href={getDashboardPath(role)}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 rounded-full pl-1.5 pr-2.5 transition-all duration-200 hover:border-primary/40 hover:bg-primary/5"
                  >
                    <Avatar className="h-6 w-6 ring-2 ring-primary/20">
                      {user.image && <AvatarImage src={user.image} alt={user.name} />}
                      <AvatarFallback className="bg-primary/15 text-[11px] font-semibold text-primary">
                        {getInitials(user.name, user.email)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="max-w-[110px] truncate text-sm font-medium">
                      {user.name || user.email}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-60 transition-transform duration-200" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold">{user.name || "Account"}</span>
                      <Badge variant={ROLE_BADGE[role]} className="shrink-0 text-[10px] uppercase">
                        {role}
                      </Badge>
                    </div>
                    <span className="truncate text-xs font-normal text-muted-foreground">
                      {user.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {roleNavItems.map(({ href, label, icon: Icon }) => (
                    <DropdownMenuItem key={href} asChild>
                      <Link href={href} className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    disabled={signingOut}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4" />
                    {signingOut ? "Signing out..." : "Logout"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild size="sm" className="rounded-full">
                <Link href="/register">Sign Up</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-1 xl:hidden">
          <ThemeToggle />
          {cartButton}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex flex-col gap-0 p-0">
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <SheetTitle>
                  <Logo href="/" markOnly={false} />
                </SheetTitle>
              </SheetHeader>

              <nav aria-label="Mobile" className="flex flex-col gap-1 px-3 py-4">
                {[
                  ...NAV_LINKS,
                  ...(!user || role === "BUYER"
                    ? [{ href: "/become-seller", label: "Become a Seller" }]
                    : []),
                  ...roleNavItems.map(({ href, label }) => ({ href, label })),
                ].map((link, i) => (
                  <motion.div
                    key={link.href}
                    initial={reduceMotion ? false : { opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: reduceMotion ? 0 : 0.05 * i, duration: 0.3 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(link.href) ? "page" : undefined}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors duration-200",
                        isActive(link.href)
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-accent"
                      )}
                    >
                      {link.label}
                      {isActive(link.href) && (
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-2 border-t border-border p-5">
                {user ? (
                  <>
                    <div className="mb-2 flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                      <Avatar className="h-9 w-9 ring-2 ring-primary/20">
                        {user.image && <AvatarImage src={user.image} alt={user.name} />}
                        <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
                          {getInitials(user.name, user.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{user.name || "Account"}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <Badge variant={ROLE_BADGE[role]} className="shrink-0 uppercase">
                        {role}
                      </Badge>
                    </div>
                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={handleLogout}
                      disabled={signingOut}
                    >
                      <LogOut className="h-4 w-4" />
                      {signingOut ? "Signing out..." : "Logout"}
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Demo Accounts
                    </p>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {DEMO_ACCOUNTS.map((account) => (
                        <Badge key={account.role} variant="violet">
                          <Link href={account.href} onClick={() => setOpen(false)}>
                            {account.role}
                          </Link>
                        </Badge>
                      ))}
                    </div>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/login" onClick={() => setOpen(false)}>
                        Login
                      </Link>
                    </Button>
                    <Button asChild className="w-full">
                      <Link href="/register" onClick={() => setOpen(false)}>
                        Sign Up
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
