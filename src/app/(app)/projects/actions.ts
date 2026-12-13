"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { projects, projectAssignments, people, partnerCompanies } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, projectInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function createProject(i: { name: string; startDate?: string; endDate?: string; partnerCompanyId?: string; amount?: string | number }) {
  const s = await requireAccess("operations", "w");
  if (!i.name?.trim()) return { ok: false as const, error: "اسم المشروع مطلوب" };
  if (i.startDate && i.endDate && i.endDate < i.startDate) return { ok: false as const, error: "تاريخ النهاية قبل البداية" };
  const amt = i.amount === undefined || String(i.amount).trim() === "" ? null : Number(String(i.amount).replace(/,/g, ""));
  if (amt !== null && (!Number.isFinite(amt) || amt < 0 || amt >= 1e12)) return { ok: false as const, error: "المبلغ غير صحيح" };
  if (i.partnerCompanyId) {
    const [pc] = /^[0-9a-f-]{36}$/i.test(i.partnerCompanyId) ? await db.select({ id: partnerCompanies.id }).from(partnerCompanies).where(and(eq(partnerCompanies.id, i.partnerCompanyId), eq(partnerCompanies.companyId, s.companyId))) : [];
    if (!pc) return { ok: false as const, error: "الشركة غير موجودة" };
  }
  const [p] = await db.insert(projects).values({ companyId: s.companyId, partnerCompanyId: i.partnerCompanyId || null, name: i.name.trim(), amount: amt === null ? null : amt.toFixed(2), startDate: i.startDate || null, endDate: i.endDate || null }).returning({ id: projects.id });
  return { ok: true as const, id: p.id };
}
export async function listProjects() {
  const s = await requireAccess("operations", "r");
  return db.select({ id: projects.id, name: projects.name, startDate: projects.startDate, endDate: projects.endDate, amount: projects.amount, status: projects.status, partnerName: partnerCompanies.name })
    .from(projects).leftJoin(partnerCompanies, eq(partnerCompanies.id, projects.partnerCompanyId)).where(eq(projects.companyId, s.companyId));
}
export async function assignPerson(projectId: string, personId: string) {
  const s = await requireAccess("operations", "w");
  if (!(await projectInCompany(s.companyId, projectId))) return { ok: false as const, error: "المشروع غير موجود" };
  if (!(await personInCompany(s.companyId, personId))) return NO_PERSON;
  await db.insert(projectAssignments).values({ companyId: s.companyId, projectId, personId }).onConflictDoNothing();
  return { ok: true as const };
}
export async function unassignPerson(projectId: string, personId: string) {
  const s = await requireAccess("operations", "w");
  await db.delete(projectAssignments).where(and(eq(projectAssignments.projectId, projectId), eq(projectAssignments.personId, personId), eq(projectAssignments.companyId, s.companyId)));
  revalidatePath(`/projects/${projectId}`);
}
export async function listAssigned(projectId: string) {
  const s = await requireAccess("operations", "r");
  return db.select({ id: people.id, fullName: people.fullName, kind: people.kind }).from(projectAssignments)
    .innerJoin(people, eq(people.id, projectAssignments.personId))
    .where(and(eq(projectAssignments.projectId, projectId), eq(projectAssignments.companyId, s.companyId)));
}
export async function createProjectAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createProject({ name: String(fd.get("name")), startDate: String(fd.get("startDate") ?? ""), endDate: String(fd.get("endDate") ?? ""), partnerCompanyId: String(fd.get("partnerCompanyId") ?? "") || undefined, amount: String(fd.get("amount") ?? "") });
  if (r.ok) revalidatePath("/projects");
  return r.ok ? { ok: true } : r;
}
export async function assignPersonAction(projectId: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await assignPerson(projectId, String(fd.get("personId")));
  if (r.ok) revalidatePath(`/projects/${projectId}`);
  return r;
}
