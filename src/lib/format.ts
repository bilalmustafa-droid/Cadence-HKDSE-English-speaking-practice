/** Small, dependency-free formatting helpers used across the UI. */

export function fmtDate(d: Date | string, opts?: Intl.DateTimeFormatOptions): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-GB", opts ?? { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function fmtDay(d: Date | string): string {
  return fmtDate(d, { day: "numeric", month: "short" });
}

export function fmtRelative(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const diffMs = Date.now() - date.getTime();
  const day = 86_400_000;
  const days = Math.round(diffMs / day);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  const months = Math.round(days / 30);
  return `${months} month${months > 1 ? "s" : ""} ago`;
}

export const band1 = (n: number) => n.toFixed(1);
export const pct = (n: number) => `${Math.round(n)}%`;
export const round0 = (n: number) => Math.round(n);

/** "+0.8" / "−0.3" / "—" — signed delta for trend chips. */
export function signed(n: number, digits = 1): string {
  if (Math.abs(n) < (digits === 0 ? 0.5 : 0.05)) return "—";
  const v = digits === 0 ? Math.round(n) : Number(n.toFixed(digits));
  return `${v > 0 ? "+" : "−"}${Math.abs(v)}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Deterministic pleasant color from a string (for avatars). */
export function colorFromString(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return `hsl(${h} 62% 48%)`;
}
