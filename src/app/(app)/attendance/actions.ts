"use server";
import { and, eq, desc, gte, lte } from "drizzle-orm";
import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { attendance, people, projects, projectAssignments, partnerCompanies } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, projectInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";
import { loadAttendanceRules, saveAttendanceRules, lateMinutes, loadProjectRules, saveProjectRules, rulesFor } from "@/lib/lateness";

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
export async function listAttendance(f: { date?: string; from?: string; to?: string; projectId?: string } = {}) {
  const s = await requireAccess("attendance", "r");
  const conds = [eq(attendance.companyId, s.companyId)];
  if (f.date) conds.push(eq(attendance.workDate, f.date));
  if (f.from) conds.push(gte(attendance.workDate, f.from));
  if (f.to) conds.push(lte(attendance.workDate, f.to));
  if (f.projectId) conds.push(eq(attendance.projectId, f.projectId));
  return db.select({ id: attendance.id, projectId: attendance.projectId, workDate: attendance.workDate, checkIn: attendance.checkIn, checkOut: attendance.checkOut, location: attendance.location, personName: people.fullName, projectName: projects.name })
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

export type AbsentGroup = { company: string; projects: { project: string; people: { id: string; fullName: string; kind: "employee" | "guide"; phone: string | null }[] }[] };
/** Absent people grouped company -> project. A person on several projects appears under each; people with no project go under "بدون مشروع". */
export async function listAbsentGrouped(date: string): Promise<{ groups: AbsentGroup[]; total: number }> {
  const s = await requireAccess("attendance", "r");
  const absent = await listAbsent(date);
  const rows = await db.select({ personId: projectAssignments.personId, project: projects.name, company: partnerCompanies.name })
    .from(projectAssignments).innerJoin(projects, eq(projects.id, projectAssignments.projectId))
    .leftJoin(partnerCompanies, eq(partnerCompanies.id, projects.partnerCompanyId))
    .where(and(eq(projectAssignments.companyId, s.companyId), eq(projects.status, "active")));
  const byPerson = new Map<string, { project: string; company: string }[]>();
  for (const r of rows) byPerson.set(r.personId, [...(byPerson.get(r.personId) ?? []), { project: r.project, company: r.company ?? "بدون شركة" }]);
  const m = new Map<string, Map<string, AbsentGroup["projects"][number]["people"]>>();
  const put = (c: string, pr: string, p: AbsentGroup["projects"][number]["people"][number]) => {
    const cm = m.get(c) ?? new Map(); m.set(c, cm); cm.set(pr, [...(cm.get(pr) ?? []), p]);
  };
  for (const p of absent) {
    const a = byPerson.get(p.id);
    if (a?.length) a.forEach((x) => put(x.company, x.project, p)); else put("بدون مشروع", "غير مسند لأي مشروع", p);
  }
  const NONE = "بدون مشروع";
  const groups = [...m].map(([company, pm]) => ({ company, projects: [...pm].map(([project, ppl]) => ({ project, people: ppl })).sort((a, b) => a.project.localeCompare(b.project, "ar")) }))
    .sort((a, b) => (a.company === NONE ? 1 : b.company === NONE ? -1 : a.company.localeCompare(b.company, "ar")));
  return { groups, total: absent.length };
}

/** Headcount present per location (falls back to project name, then "غير محدد"). */
export async function locationSummary(date: string) {
  const rows = await listAttendance({ date });
  const m = new Map<string, number>();
  for (const r of rows) { const k = r.location || r.projectName || "غير محدد"; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].map(([location, count]) => ({ location, count })).sort((a, b) => b.count - a.count);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const hm = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", hour12: false }).format(d) : "");
/** Excel of attendance for a day or a date range (one row per punch, oldest day first). */
export async function exportAttendanceXlsx(f: { from: string; to?: string }): Promise<Buffer> {
  const to = f.to || f.from;
  if (!DAY.test(f.from) || !DAY.test(to) || to < f.from) throw new Error("تاريخ غير صحيح");
  const cid = (await requireAccess("attendance", "r")).companyId;
  const base = await loadAttendanceRules(cid), byProject = await loadProjectRules(cid, base);
  const rows = (await listAttendance({ from: f.from, to })).sort((a, b) => a.workDate.localeCompare(b.workDate) || +(a.checkIn ?? 0) - +(b.checkIn ?? 0));
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("الحضور", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "التاريخ", key: "date", width: 13 }, { header: "الاسم", key: "name", width: 28 }, { header: "المشروع", key: "project", width: 20 },
    { header: "الموقع", key: "location", width: 26 }, { header: "الحضور", key: "in", width: 10 }, { header: "الانصراف", key: "out", width: 10 }, { header: "المدة (ساعة)", key: "hours", width: 13 }, { header: "التأخير (دقيقة)", key: "late", width: 15 },
  ];
  ws.getRow(1).font = { bold: true };
  for (const r of rows) { const late = lateMinutes(r.checkIn, rulesFor(base, byProject, r.projectId)); const row = ws.addRow({ date: r.workDate, name: r.personName, project: r.projectName ?? "", location: r.location ?? "", in: hm(r.checkIn), out: hm(r.checkOut), hours: r.checkIn && r.checkOut ? Math.round((+r.checkOut - +r.checkIn) / 36000) / 100 : "", late: late || "" }); if (late) row.font = { color: { argb: "FFB91C1C" } }; }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function getAttendanceRules() {
  const s = await requireAccess("attendance", "r");
  const base = await loadAttendanceRules(s.companyId);
  return { base, byProject: await loadProjectRules(s.companyId, base) };
}
/** Plain form action: sets (or, with the clear button, removes) one project's own work start time. */
export async function saveProjectRulesForm(projectId: string, fd: FormData): Promise<void> {
  const s = await requireAccess("attendance", "w");
  if (!(await projectInCompany(s.companyId, projectId))) return;
  const clear = fd.get("clear") !== null;
  await saveProjectRules(s.companyId, projectId, clear ? null : { start: String(fd.get("start") ?? ""), graceMin: Number(fd.get("grace") || 0) });
  revalidatePath("/attendance");
}
export async function saveAttendanceRulesAction(_p: FormState, fd: FormData): Promise<FormState> {
  const s = await requireAccess("attendance", "w");
  const r = await saveAttendanceRules(s.companyId, { start: String(fd.get("start") ?? ""), graceMin: Number(fd.get("grace") || 0) });
  if (r.ok) revalidatePath("/attendance");
  return r;
}
