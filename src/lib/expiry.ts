export type ExpiryStatus = "valid" | "expiring" | "expired";
export const EXPIRY_WARN_DAYS = 30;

/** Today's date (YYYY-MM-DD) in Asia/Riyadh. */
export function todayInRiyadh(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
const dayNum = (d: string) => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000);

export function expiryStatus(expiry: string, today: string): ExpiryStatus {
  const left = dayNum(expiry) - dayNum(today);
  if (left < 0) return "expired";
  return left <= EXPIRY_WARN_DAYS ? "expiring" : "valid";
}
