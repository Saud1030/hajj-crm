"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { projects, projectAssignments, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, projectInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function createProject(i: { name: string; startDate?: string; endDate?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!i.name?.trim()) return { ok: false as const, error: "اسم المشروع مطلوب" };
  if (i.startDate && i.endDate && i.endDate < i.startDate) return { ok: false as const, error: "تاريخ النهاية قبل البداية" };
  const [p] = await db.insert(projects).values({ companyId: s.companyId, name: i.name.trim(), startDate: i.startDate || null, endDate: i.endDate || null }).returning({ id: projects.id });
  return { ok: true as const, id: p.id };
}
export async function listProjects() {
  const s = await requireRole("admin", "data_entry");
  return db.select().from(projects).where(eq(projects.companyId, s.companyId));
}
export async function assignPerson(projectId: string, personId: string) {
  const s = await requireRole("admin", "data_entry");
  if (!(await projectInCompany(s.companyId, projectId))) return { ok: false as const, error: "المشروع غير موجود" };
  if (!(await personInCompany(s.companyId, personId))) return NO_PERSON;
  await db.insert(projectAssignments).values({ companyId: s.companyId, projectId, personId }).onConflictDoNothing();
  return { ok: true as const };
}
export async function unassignPerson(projectId: string, personId: string) {
  const s = await requireRole("admin", "data_entry");
  await db.delete(projectAssignments).where(and(eq(projectAssignments.projectId, projectId), eq(projectAssignments.personId, personId), eq(projectAssignments.companyId, s.companyId)));
  revalidatePath(`/projects/${projectId}`);
}
export async function listAssigned(projectId: string) {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: people.id, fullName: people.fullName, kind: people.kind }).from(projectAssignments)
    .innerJoin(people, eq(people.id, projectAssignments.personId))
    .where(and(eq(projectAssignments.projectId, projectId), eq(projectAssignments.companyId, s.companyId)));
}
export async function createProjectAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createProject({ name: String(fd.get("name")), startDate: String(fd.get("startDate") ?? ""), endDate: String(fd.get("endDate") ?? "") });
  if (r.ok) revalidatePath("/projects");
  return r.ok ? { ok: true } : r;
}
export async function assignPersonAction(projectId: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await assignPerson(projectId, String(fd.get("personId")));
  if (r.ok) revalidatePath(`/projects/${projectId}`);
  return r;
}
