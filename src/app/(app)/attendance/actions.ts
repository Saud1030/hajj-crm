"use server";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { attendance, people, projects } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, projectInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function recordAttendance(i: { personId: string; projectId?: string; workDate: string; checkIn: string; checkOut?: string; location?: string }) {
  const s = await requireAccess("attendance", "w");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (i.projectId && !(await projectInCompany(s.companyId, i.projectId))) return { ok: false as const, error: "المشروع غير موجود" };
  const inT = new Date(i.checkIn); const outT = i.checkOut ? new Date(i.checkOut) : null;
  if (!i.workDate || isNaN(+inT)) return { ok: false as const, error: "التاريخ ووقت الحضور مطلوبان" };
  if (outT && (isNaN(+outT) || outT < inT)) return { ok: false as const, error: "وقت الانصراف يجب أن يكون بعد الحضور" };
  await db.insert(attendance).values({ companyId: s.companyId, personId: i.personId, projectId: i.projectId || null, workDate: i.workDate, checkIn: inT, checkOut: outT, location: i.location || null });
  return { ok: true as const };
}
export async function listAttendance(f: { date?: string; projectId?: string } = {}) {
  const s = await requireAccess("attendance", "r");
  const conds = [eq(attendance.companyId, s.companyId)];
  if (f.date) conds.push(eq(attendance.workDate, f.date));
  if (f.projectId) conds.push(eq(attendance.projectId, f.projectId));
  return db.select({ id: attendance.id, workDate: attendance.workDate, checkIn: attendance.checkIn, checkOut: attendance.checkOut, location: attendance.location, personName: people.fullName, projectName: projects.name })
    .from(attendance).innerJoin(people, eq(people.id, attendance.personId)).leftJoin(projects, eq(projects.id, attendance.projectId))
    .where(and(...conds)).orderBy(desc(attendance.checkIn));
}
export async function recordAttendanceAction(_p: FormState, fd: FormData): Promise<FormState> {
  const date = String(fd.get("workDate")); const tin = String(fd.get("checkIn")); const tout = String(fd.get("checkOut") ?? "");
  const r = await recordAttendance({ personId: String(fd.get("personId")), projectId: String(fd.get("projectId") ?? ""), workDate: date, checkIn: `${date}T${tin || "00:00"}:00+03:00`, checkOut: tout ? `${date}T${tout}:00+03:00` : undefined, location: String(fd.get("location") ?? "") });
  if (r.ok) revalidatePath("/attendance");
  return r;
}

/** Active people with no attendance record on the given day (default: today in Riyadh). */
export async function listAbsent(date: string) {
  const s = await requireAccess("attendance", "r");
  const [all, present] = await Promise.all([
    db.select({ id: people.id, fullName: people.fullName, kind: people.kind, phone: people.phone }).from(people).where(and(eq(people.companyId, s.companyId), eq(people.status, "active"))),
    db.select({ personId: attendance.personId }).from(attendance).where(and(eq(attendance.companyId, s.companyId), eq(attendance.workDate, date))),
  ]);
  const here = new Set(present.map((r) => r.personId));
  return all.filter((p) => !here.has(p.id));
}

/** Headcount present per location (falls back to project name, then "غير محدد"). */
export async function locationSummary(date: string) {
  const rows = await listAttendance({ date });
  const m = new Map<string, number>();
  for (const r of rows) { const k = r.location || r.projectName || "غير محدد"; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].map(([location, count]) => ({ location, count })).sort((a, b) => b.count - a.count);
}
