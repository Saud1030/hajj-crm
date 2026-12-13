"use server";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { evaluations, people } from "@/db/schema";
import { requireAccess, requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { overall, type Scores } from "@/lib/evalscore";
import type { FormState } from "@/components/ActionForm";

const okScore = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;

export async function addEvaluation(i: Scores & { personId: string; date: string; notes?: string }) {
  const s = await requireAccess("hr", "w");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.date || !/^\d{4}-\d{2}-\d{2}$/.test(i.date)) return { ok: false as const, error: "التاريخ مطلوب" };
  if (![i.commitment, i.performance, i.teamwork, i.behavior].every(okScore)) return { ok: false as const, error: "كل معيار من 1 إلى 5" };
  await db.insert(evaluations).values({ companyId: s.companyId, personId: i.personId, evaluatorUserId: s.userId, evaluatorName: s.name, date: i.date,
    commitment: i.commitment, performance: i.performance, teamwork: i.teamwork, behavior: i.behavior, notes: i.notes?.trim() || null });
  revalidatePath("/evaluations"); revalidatePath(`/people/${i.personId}`);
  return { ok: true as const };
}
export async function listEvaluations(personId?: string) {
  const s = await requireAccess("hr", "r");
  const conds = [eq(evaluations.companyId, s.companyId)];
  if (personId) conds.push(eq(evaluations.personId, personId));
  const rows = await db.select({ id: evaluations.id, personId: evaluations.personId, personName: people.fullName, date: evaluations.date, evaluatorName: evaluations.evaluatorName, notes: evaluations.notes,
    commitment: evaluations.commitment, performance: evaluations.performance, teamwork: evaluations.teamwork, behavior: evaluations.behavior })
    .from(evaluations).innerJoin(people, eq(people.id, evaluations.personId)).where(and(...conds)).orderBy(desc(evaluations.date), desc(evaluations.createdAt));
  return rows.map((r) => ({ ...r, total: overall(r) }));
}
/** Average overall rating per person, best first. */
export async function ratingSummary() {
  const rows = await listEvaluations();
  const m = new Map<string, { personId: string; name: string; sum: number; n: number }>();
  for (const r of rows) { const x = m.get(r.personId) ?? { personId: r.personId, name: r.personName, sum: 0, n: 0 }; x.sum += r.total; x.n++; m.set(r.personId, x); }
  return [...m.values()].map((x) => ({ personId: x.personId, name: x.name, avg: Math.round((x.sum / x.n) * 10) / 10, count: x.n })).sort((a, b) => b.avg - a.avg);
}
export async function companyAverage() {
  const rows = await listEvaluations();
  return { count: rows.length, avg: rows.length ? Math.round((rows.reduce((t, r) => t + r.total, 0) / rows.length) * 10) / 10 : 0 };
}
export async function deleteEvaluation(id: string) {
  const s = await requireRole("admin");
  await db.delete(evaluations).where(and(eq(evaluations.id, id), eq(evaluations.companyId, s.companyId)));
  revalidatePath("/evaluations");
}
export async function addEvaluationAction(_p: FormState, fd: FormData): Promise<FormState> {
  const n = (k: string) => Number(fd.get(k));
  return addEvaluation({ personId: String(fd.get("personId")), date: String(fd.get("date")), commitment: n("commitment"), performance: n("performance"), teamwork: n("teamwork"), behavior: n("behavior"), notes: String(fd.get("notes") ?? "") });
}
