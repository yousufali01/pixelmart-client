/**
 * Post-login destinations: only same-site relative paths. Rejects absolute and
 * protocol-relative URLs (including the `/\\host` form browsers treat as
 * `//host`) and loops back to the auth pages.
 */
export function getSafeRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = String(raw).trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (/[\u0000-\u001f]/.test(value)) return null;
  if (/^\/(login|register)(\/|\?|#|$)/.test(value)) return null;
  return value;
}
