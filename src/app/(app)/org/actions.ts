"use server";
import { and, eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { partnerCompanies, offices, departments, teams, teamMembers, people, projects } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, projectInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

const UUID = /^[0-9a-f-]{36}$/i;
const err = (error: string) => ({ ok: false as const, error });
const blank = (v?: string) => v?.trim() || null;

/** Optional person reference: empty is fine, a foreign or unknown id is not. */
async function optionalPerson(companyId: string, id?: string) {
  if (!id) return true;
  return personInCompany(companyId, id);
}
async function ownedBy(table: typeof offices | typeof departments | typeof teams, companyId: string, id?: string) {
  if (!id || !UUID.test(id)) return false;
  const [r] = await db.select({ id: table.id }).from(table).where(and(eq(table.id, id), eq(table.companyId, companyId)));
  return !!r;
}

// ---- Companies (client / partner companies) ----
export async function addPartner(i: { name: string; contactName?: string; phone?: string }) {
  const s = await requireRole("admin", "data_entry");
  const name = i.name?.trim();
  if (!name) return err("اسم الشركة مطلوب");
  const [d] = await db.select({ id: partnerCompanies.id }).from(partnerCompanies).where(and(eq(partnerCompanies.companyId, s.companyId), eq(partnerCompanies.name, name)));
  if (d) return err("الشركة مسجلة مسبقاً");
  await db.insert(partnerCompanies).values({ companyId: s.companyId, name, contactName: blank(i.contactName), phone: blank(i.phone) });
  return { ok: true as const };
}
export async function listPartners() {
  const s = await requireRole("admin", "data_entry");
  return db.select().from(partnerCompanies).where(eq(partnerCompanies.companyId, s.companyId)).orderBy(asc(partnerCompanies.name));
}

// ---- Offices ----
export async function addOffice(i: { name: string; city?: string; address?: string; phone?: string; managerId?: string }) {
  const s = await requireRole("admin", "data_entry");
  const name = i.name?.trim();
  if (!name) return err("اسم المكتب مطلوب");
  if (!(await optionalPerson(s.companyId, i.managerId || undefined))) return NO_PERSON;
  await db.insert(offices).values({ companyId: s.companyId, name, city: blank(i.city), address: blank(i.address), phone: blank(i.phone), managerPersonId: i.managerId || null });
  return { ok: true as const };
}
export async function listOffices() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: offices.id, name: offices.name, city: offices.city, address: offices.address, phone: offices.phone, manager: people.fullName })
    .from(offices).leftJoin(people, eq(people.id, offices.managerPersonId)).where(eq(offices.companyId, s.companyId)).orderBy(asc(offices.name));
}

// ---- Departments ----
export async function addDepartment(i: { name: string; officeId?: string; headId?: string }) {
  const s = await requireRole("admin", "data_entry");
  const name = i.name?.trim();
  if (!name) return err("اسم القسم مطلوب");
  if (i.officeId && !(await ownedBy(offices, s.companyId, i.officeId))) return err("المكتب غير موجود");
  if (!(await optionalPerson(s.companyId, i.headId || undefined))) return NO_PERSON;
  const [d] = await db.select({ id: departments.id }).from(departments).where(and(eq(departments.companyId, s.companyId), eq(departments.name, name)));
  if (d) return err("القسم مسجل مسبقاً");
  await db.insert(departments).values({ companyId: s.companyId, name, officeId: i.officeId || null, headPersonId: i.headId || null });
  return { ok: true as const };
}
export async function assignToDepartment(personId: string, departmentId: string) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, personId))) return NO_PERSON;
  if (!(await ownedBy(departments, s.companyId, departmentId))) return err("القسم غير موجود");
  await db.update(people).set({ departmentId }).where(and(eq(people.id, personId), eq(people.companyId, s.companyId)));
  return { ok: true as const };
}
export async function removeFromDepartment(personId: string) {
  const s = await requireRole("admin", "data_entry");
  await db.update(people).set({ departmentId: null }).where(and(eq(people.id, personId), eq(people.companyId, s.companyId)));
  revalidatePath("/departments");
}
export async function listDepartments() {
  const s = await requireRole("admin", "data_entry");
  const deps = await db.select({ id: departments.id, name: departments.name, office: offices.name, head: people.fullName })
    .from(departments).leftJoin(offices, eq(offices.id, departments.officeId)).leftJoin(people, eq(people.id, departments.headPersonId))
    .where(eq(departments.companyId, s.companyId)).orderBy(asc(departments.name));
  const members = await db.select({ id: people.id, name: people.fullName, departmentId: people.departmentId }).from(people).where(eq(people.companyId, s.companyId));
  return deps.map((d) => ({ ...d, members: members.filter((m) => m.departmentId === d.id) }));
}

// ---- Teams ----
export async function createTeam(i: { name: string; projectId?: string; leaderId?: string }) {
  const s = await requireRole("admin", "data_entry");
  const name = i.name?.trim();
  if (!name) return err("اسم الفريق مطلوب");
  if (i.projectId && !(await projectInCompany(s.companyId, i.projectId))) return err("المشروع غير موجود");
  if (!(await optionalPerson(s.companyId, i.leaderId || undefined))) return NO_PERSON;
  const [t] = await db.insert(teams).values({ companyId: s.companyId, name, projectId: i.projectId || null, leaderPersonId: i.leaderId || null }).returning({ id: teams.id });
  if (i.leaderId) await db.insert(teamMembers).values({ companyId: s.companyId, teamId: t.id, personId: i.leaderId }).onConflictDoNothing();
  return { ok: true as const, id: t.id };
}
export async function addTeamMember(teamId: string, personId: string) {
  const s = await requireRole("admin", "data_entry");
  if (!(await ownedBy(teams, s.companyId, teamId))) return err("الفريق غير موجود");
  if (!(await personInCompany(s.companyId, personId))) return NO_PERSON;
  await db.insert(teamMembers).values({ companyId: s.companyId, teamId, personId }).onConflictDoNothing();
  return { ok: true as const };
}
export async function removeTeamMember(teamId: string, personId: string) {
  const s = await requireRole("admin", "data_entry");
  await db.delete(teamMembers).where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.personId, personId), eq(teamMembers.companyId, s.companyId)));
  revalidatePath("/teams");
}
export async function listTeams() {
  const s = await requireRole("admin", "data_entry");
  const ts = await db.select({ id: teams.id, name: teams.name, leaderId: teams.leaderPersonId, project: projects.name })
    .from(teams).leftJoin(projects, eq(projects.id, teams.projectId)).where(eq(teams.companyId, s.companyId)).orderBy(asc(teams.name));
  const ms = await db.select({ teamId: teamMembers.teamId, id: people.id, name: people.fullName }).from(teamMembers)
    .innerJoin(people, eq(people.id, teamMembers.personId)).where(eq(teamMembers.companyId, s.companyId));
  return ts.map((t) => ({ ...t, members: ms.filter((m) => m.teamId === t.id), leader: ms.find((m) => m.id === t.leaderId)?.name ?? null }));
}

// ---- form actions ----
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
export async function addPartnerAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addPartner({ name: str(fd, "name"), contactName: str(fd, "contactName"), phone: str(fd, "phone") });
  if (r.ok) revalidatePath("/companies"); return r;
}
export async function addOfficeAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addOffice({ name: str(fd, "name"), city: str(fd, "city"), address: str(fd, "address"), phone: str(fd, "phone"), managerId: str(fd, "managerId") });
  if (r.ok) revalidatePath("/offices"); return r;
}
export async function addDepartmentAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addDepartment({ name: str(fd, "name"), officeId: str(fd, "officeId"), headId: str(fd, "headId") });
  if (r.ok) revalidatePath("/departments"); return r;
}
export async function assignDepartmentAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await assignToDepartment(str(fd, "personId"), str(fd, "departmentId"));
  if (r.ok) revalidatePath("/departments"); return r;
}
export async function createTeamAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createTeam({ name: str(fd, "name"), projectId: str(fd, "projectId"), leaderId: str(fd, "leaderId") });
  if (r.ok) revalidatePath("/teams"); return r.ok ? { ok: true } : r;
}
export async function addTeamMemberAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addTeamMember(str(fd, "teamId"), str(fd, "personId"));
  if (r.ok) revalidatePath("/teams"); return r;
}
export async function removeTeamMemberForm(teamId: string, personId: string) { await removeTeamMember(teamId, personId); }
export async function removeFromDepartmentForm(personId: string) { await removeFromDepartment(personId); }
