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

export type TaskPhase = "done" | "overdue" | "upcoming" | "active";
/** Where a task stands against its time window (all dates YYYY-MM-DD, Riyadh). */
export function taskPhase(t: { status: string; startDate: string | null; dueDate: string | null }, today: string): { phase: TaskPhase; daysLeft: number | null } {
  if (t.status === "done") return { phase: "done", daysLeft: null };
  const left = t.dueDate ? dayNum(t.dueDate) - dayNum(today) : null;
  if (t.dueDate && left! < 0) return { phase: "overdue", daysLeft: left };
  if (t.startDate && t.startDate > today) return { phase: "upcoming", daysLeft: left };
  return { phase: "active", daysLeft: left };
}
/** Inclusive length of the window in days, or null when either end is missing. */
export const taskSpanDays = (start: string | null, end: string | null) => (start && end ? dayNum(end) - dayNum(start) + 1 : null);
