"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, LogOut, Mail, Save, ShieldCheck, UserCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient, signOut } from "@/lib/auth-client";
import { apiRequest, formatDate } from "@/lib/dashboard-api";
import { validatePassword } from "@/lib/password";
import { useToast } from "@/providers/ToastProvider";

type Rec = Record<string, unknown>;

/** First letters of the first two words — the same rule as the dashboard top bar. */
function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "PM"
  );
}
type Msg = { type: "ok" | "err"; text: string } | null;

function Notice({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p
      role={msg.type === "err" ? "alert" : "status"}
      className={
        msg.type === "err"
          ? "rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
          : "rounded-xl bg-mint/15 px-3 py-2 text-sm text-[hsl(var(--mint-strong))]"
      }
    >
      {msg.text}
    </p>
  );
}

/**
 * Account pages shared by every role, using only existing endpoints:
 * GET/PATCH /auth/me ({ name, image, phone, bio }) and Better Auth's
 * change-password. "profile" edits the public details; "settings" shows the
 * account record, password change and sign-out.
 */
export function AccountSettings({ mode }: { mode: "profile" | "settings" }) {
  const router = useRouter();
  const { toast } = useToast();
  const [me, setMe] = React.useState<Rec | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [image, setImage] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [profileMsg, setProfileMsg] = React.useState<Msg>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [pwBusy, setPwBusy] = React.useState(false);
  const [pwMsg, setPwMsg] = React.useState<Msg>(null);
  const [signingOut, setSigningOut] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest<Rec>("/auth/me");
      const u = ((res.data?.user as Rec | undefined) ?? res.data) || {};
      setMe(u);
      setName(String(u.name ?? ""));
      setImage(u.image ? String(u.image) : "");
      setPhone(typeof u.phone === "string" ? u.phone : "");
      setBio(typeof u.bio === "string" ? u.bio : "");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Your account could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => void load(), [load]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    if (name.trim().length < 2) return setProfileMsg({ type: "err", text: "Name must be at least 2 characters." });
    if (image && !/^https?:\/\/\S+$/i.test(image)) return setProfileMsg({ type: "err", text: "Photo URL must start with http:// or https://." });
    if (phone && (phone.length > 30 || !/^[0-9+\-()\s]+$/.test(phone)))
      return setProfileMsg({ type: "err", text: "Phone may contain digits, spaces, +, - and parentheses (max 30)." });
    if (bio.length > 500) return setProfileMsg({ type: "err", text: "Bio must be 500 characters or fewer." });
    setSaving(true);
    try {
      const res = await apiRequest<Rec>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), image: image.trim(), phone: phone.trim(), bio: bio.trim() }),
      });
      setMe((prev) => ({ ...(prev ?? {}), ...(res.data ?? {}) }));
      setProfileMsg({ type: "ok", text: "Profile updated successfully." });
      toast.success("Profile updated", "Your profile has been saved.");
      authClient.$store.notify("$sessionSignal");
      router.refresh();
    } catch (err) {
      const text = err instanceof Error ? err.message : "Could not update profile.";
      setProfileMsg({ type: "err", text });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    const check = validatePassword(newPassword);
    if (!check.valid) return setPwMsg({ type: "err", text: check.message || "Password is too weak." });
    setPwBusy(true);
    try {
      const res = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: false });
      if (res.error) {
        setPwMsg({ type: "err", text: res.error.message || "Password change failed." });
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setPwMsg({ type: "ok", text: "Password changed successfully." });
        toast.success("Password updated", "Your new password is active.");
      }
    } catch {
      setPwMsg({ type: "err", text: "Could not change password." });
    } finally {
      setPwBusy(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Logout failed", "Please try again.");
      setSigningOut(false);
    }
  };

  if (loading)
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  if (loadError)
    return (
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-6 text-sm text-destructive">
          {loadError}
          <Button size="sm" variant="outline" onClick={() => void load()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );

  const role = String(me?.role ?? "").toLowerCase();

  if (mode === "profile")
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCircle className="h-4 w-4 text-primary" />
            Profile information
          </CardTitle>
          <CardDescription>Your name and photo appear in the dashboard and on your reviews.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-16 w-16 rounded-2xl border border-border object-cover" />
              ) : (
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 font-display text-xl font-bold text-primary">
                  {initialsOf(name || String(me?.email ?? ""))}
                </span>
              )}
              <div className="text-sm">
                <p className="font-semibold">{name || "Unnamed account"}</p>
                <p className="capitalize text-muted-foreground">{role || "member"}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="acct-name">Full name</Label>
                <Input id="acct-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-phone">Phone (optional)</Label>
                <Input id="acct-phone" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acct-image">Photo URL (optional)</Label>
              <Input id="acct-image" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://…" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acct-bio">Bio (optional)</Label>
              <textarea
                id="acct-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={500}
                rows={3}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Notice msg={profileMsg} />
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save profile
            </Button>
          </form>
        </CardContent>
      </Card>
    );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4 text-primary" />
            Account
          </CardTitle>
          <CardDescription>Your sign-in identity. Only an admin can change roles.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y divide-border text-sm">
            {(
              [
                ["Email", String(me?.email ?? "—")],
                ["Email verified", me?.emailVerified ? "Yes" : "No"],
                ["Role", role ? role[0].toUpperCase() + role.slice(1) : "—"],
                ["Account status", ((s) => s[0].toUpperCase() + s.slice(1))(String(me?.status || "active"))],
                ["Member since", formatDate(me?.createdAt)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="truncate font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <Button variant="outline" className="mt-5 w-full text-destructive hover:text-destructive" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            Sign out
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-primary" />
            Change password
          </CardTitle>
          <CardDescription>
            At least 6 characters with an uppercase and a lowercase letter. Accounts that only use Google sign-in have no password to change.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pw-current">Current password</Label>
              <Input id="pw-current" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw-new">New password</Label>
              <Input id="pw-new" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <Notice msg={pwMsg} />
            <Button type="submit" disabled={pwBusy || !currentPassword || !newPassword}>
              {pwBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
