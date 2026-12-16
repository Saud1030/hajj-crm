import { and, eq, inArray, like } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";

export type AttendanceRules = { start: string; graceMin: number };
export const DEFAULT_RULES: AttendanceRules = { start: "08:00", graceMin: 0 };
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function loadAttendanceRules(companyId: string): Promise<AttendanceRules> {
  const rows = await db.select().from(settings).where(and(eq(settings.companyId, companyId), inArray(settings.key, ["att_start", "att_grace"])));
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const start = get("att_start"), grace = Number(get("att_grace"));
  return { start: start && HM.test(start) ? start : DEFAULT_RULES.start, graceMin: Number.isInteger(grace) && grace >= 0 && grace <= 240 ? grace : DEFAULT_RULES.graceMin };
}
export async function saveAttendanceRules(companyId: string, r: AttendanceRules) {
  if (!HM.test(r.start)) return { ok: false as const, error: "وقت الدوام غير صحيح" };
  if (!Number.isInteger(r.graceMin) || r.graceMin < 0 || r.graceMin > 240) return { ok: false as const, error: "المهلة من 0 إلى 240 دقيقة" };
  for (const [key, value] of [["att_start", r.start], ["att_grace", String(r.graceMin)]] as const)
    await db.insert(settings).values({ companyId, key, value }).onConflictDoUpdate({ target: [settings.companyId, settings.key], set: { value } });
  return { ok: true as const };
}

/** Minutes after the official start (Riyadh time) when the person checked in; 0 when on time or within the grace. */
export function lateMinutes(checkIn: Date | null, rules: AttendanceRules): number {
  if (!checkIn) return 0;
  const local = new Date(+checkIn + 3 * 3600000); // Riyadh is UTC+3 all year
  const at = local.getUTCHours() * 60 + local.getUTCMinutes();
  const start = +rules.start.slice(0, 2) * 60 + +rules.start.slice(3);
  return at - start > rules.graceMin ? at - start : 0;
}
/** The day and the two days before it, newest first ("YYYY-MM-DD"). */
export function lastThreeDays(today: string): string[] {
  const t = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
  return [0, 1, 2].map((n) => new Date(t - n * 86400000).toISOString().slice(0, 10));
}

/** Per-project work start times: settings keys `att_start:<projectId>` and `att_grace:<projectId>`. A project without them uses the company default. */
export type ProjectRules = Record<string, AttendanceRules>;
export async function loadProjectRules(companyId: string, base: AttendanceRules): Promise<ProjectRules> {
  const rows = await db.select().from(settings).where(and(eq(settings.companyId, companyId), like(settings.key, "att_start:%")));
  const graces = await db.select().from(settings).where(and(eq(settings.companyId, companyId), like(settings.key, "att_grace:%")));
  const out: ProjectRules = {};
  for (const r of rows) {
    if (!HM.test(r.value)) continue;
    const id = r.key.slice("att_start:".length);
    const g = Number(graces.find((x) => x.key === `att_grace:${id}`)?.value);
    out[id] = { start: r.value, graceMin: Number.isInteger(g) && g >= 0 && g <= 240 ? g : base.graceMin };
  }
  return out;
}
/** `null` clears the project's own time so it follows the company default again. */
export async function saveProjectRules(companyId: string, projectId: string, r: AttendanceRules | null) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return { ok: false as const, error: "المشروع غير صحيح" };
  if (r === null) {
    await db.delete(settings).where(and(eq(settings.companyId, companyId), inArray(settings.key, [`att_start:${projectId}`, `att_grace:${projectId}`])));
    return { ok: true as const };
  }
  if (!HM.test(r.start)) return { ok: false as const, error: "وقت الدوام غير صحيح" };
  if (!Number.isInteger(r.graceMin) || r.graceMin < 0 || r.graceMin > 240) return { ok: false as const, error: "المهلة من 0 إلى 240 دقيقة" };
  for (const [key, value] of [[`att_start:${projectId}`, r.start], [`att_grace:${projectId}`, String(r.graceMin)]] as const)
    await db.insert(settings).values({ companyId, key, value }).onConflictDoUpdate({ target: [settings.companyId, settings.key], set: { value } });
  return { ok: true as const };
}
export const rulesFor = (base: AttendanceRules, byProject: ProjectRules, projectId: string | null): AttendanceRules => (projectId && byProject[projectId]) || base;
