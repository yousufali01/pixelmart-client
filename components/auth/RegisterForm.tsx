"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Check, Eye, EyeOff, Loader2, UserPlus, X } from "lucide-react";

import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { isGoogleAuthEnabled, signUp } from "@/lib/auth-client";
import { validatePassword } from "@/lib/password";
import { cn } from "@/lib/utils";
import { getSafeRedirect } from "@/lib/redirect";
import { useToast } from "@/providers/ToastProvider";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const redirectParam = getSafeRedirect(searchParams.get("redirect"));

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [photoUrl, setPhotoUrl] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const pwCheck = validatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    const trimmedPhoto = photoUrl.trim();
    if (trimmedPhoto && !/^https?:\/\/\S+$/i.test(trimmedPhoto)) {
      setError("Profile photo must be a direct image link starting with http:// or https://.");
      return;
    }
    if (!pwCheck.valid) {
      setError(pwCheck.message || "Please choose a stronger password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      // Buyer is default on backend; never send role from client.
      const res = await signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
        ...(trimmedPhoto ? { image: trimmedPhoto } : {}),
      });

      if (res.error) {
        const msg = res.error.message || "Could not create account.";
        setError(msg);
        toast.error("Registration failed", msg);
        setLoading(false);
        return;
      }

      toast.success("Account created!", "Welcome to PixelMart.");
      router.push(redirectParam || "/dashboard/buyer");
      router.refresh();
    } catch {
      setError("Unable to register right now. Please try again.");
      toast.error("Registration failed", "Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isGoogleAuthEnabled && (
        <>
          <GoogleAuthButton
            callbackURL={redirectParam || "/dashboard/buyer"}
            label="Sign up with Google"
            onError={(msg) => setError(msg)}
          />
          <div className="relative flex items-center py-1">
            <Separator className="flex-1" />
            <span className="px-3 text-xs uppercase tracking-wider text-muted-foreground">
              or register with email
            </span>
            <Separator className="flex-1" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="reg-name">Full Name</Label>
          <Input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-email">Email</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-photo">
            Profile Photo URL <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="reg-photo"
            type="url"
            inputMode="url"
            placeholder="https://i.ibb.co/your-photo.jpg"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            maxLength={2048}
          />
          <p className="text-xs text-muted-foreground">Paste a direct image link, e.g. from imgbb.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-password">Password</Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/40 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Password strength</span>
                <span
                  className={cn(
                    "font-semibold",
                    pwCheck.score === 5
                      ? "text-mint"
                      : pwCheck.score >= 3
                        ? "text-amber-500"
                        : "text-destructive"
                  )}
                >
                  {pwCheck.strengthLabel}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div
                    key={step}
                    className={cn(
                      "h-1.5 rounded-full transition-colors",
                      pwCheck.score >= step
                        ? pwCheck.score === 5
                          ? "bg-mint"
                          : pwCheck.score >= 3
                            ? "bg-amber-500"
                            : "bg-destructive"
                        : "bg-border"
                    )}
                  />
                ))}
              </div>
              <ul className="grid grid-cols-1 gap-1 pt-1 text-xs sm:grid-cols-2">
                {pwCheck.checks.map((c) => (
                  <li
                    key={c.label}
                    className={cn(
                      "flex items-center gap-1.5",
                      c.passed ? "text-mint" : "text-muted-foreground"
                    )}
                  >
                    {c.passed ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-confirm">Confirm Password</Label>
          <Input
            id="reg-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Create Buyer Account
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground">
        New accounts start with the Buyer role. Want to sell?{" "}
        <Link href="/become-seller" className="font-medium text-primary hover:underline">
          Apply as a Seller
        </Link>{" "}
        after signing up.
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login"}
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
