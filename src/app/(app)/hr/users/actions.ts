"use server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users, people, tasks } from "@/db/schema";
import { personInCompany } from "@/lib/ownership";
import { requireRole, requireAccess } from "@/lib/guard";
import { normalizeRoles, type Role } from "@/lib/roles";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { FormState } from "@/components/ActionForm";

export async function listUsers() {
  const s = await requireRole("admin");
  return db.select({
    id: users.id, name: users.name, email: users.email, role: users.role, extraRoles: users.extraRoles, active: users.active, createdAt: users.createdAt, personId: users.personId, resetRequestedAt: users.resetRequestedAt,
    personName: people.fullName, personNationalId: people.nationalId, personPhone: people.phone, personNationality: people.nationality, personTitle: people.title,
  }).from(users).leftJoin(people, eq(people.id, users.personId)).where(eq(users.companyId, s.companyId)).orderBy(users.createdAt);
}
export async function getUser(id: string) {
  const s = await requireRole("admin");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [u] = await db.select({
    id: users.id, name: users.name, email: users.email, role: users.role, extraRoles: users.extraRoles, active: users.active, createdAt: users.createdAt, personId: users.personId,
    personName: people.fullName, personNationalId: people.nationalId, personPhone: people.phone, personNationality: people.nationality, personTitle: people.title, personKind: people.kind,
  }).from(users).leftJoin(people, eq(people.id, users.personId)).where(and(eq(users.id, id), eq(users.companyId, s.companyId)));
  return u ?? null;
}
export async function createUser(input: { name: string; email: string; password: string; role?: Role; roles?: string[]; personId?: string }) {
  const s = await requireRole("admin");
  const n = normalizeRoles(input.roles ?? (input.role ? [input.role] : []));
  if (!n.ok) return { ok: false as const, error: n.error };
  const [role, ...extra] = n.roles;
  const email = input.email.trim().toLowerCase();
  if (!email || input.password.length < 8) return { ok: false as const, error: "البريد مطلوب وكلمة المرور 8 أحرف على الأقل" };
  if (role === "field" && (!input.personId || !(await personInCompany(s.companyId, input.personId)))) return { ok: false as const, error: "الحساب الميداني يحتاج شخصاً من الموظفين والمرشدين" };
  const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (dup) return { ok: false as const, error: "هذا البريد مسجل مسبقاً" };
  await db.insert(users).values({ companyId: s.companyId, name: input.name.trim(), email, passwordHash: await hashPassword(input.password), role, extraRoles: extra, personId: role === "field" ? input.personId : null });
  return { ok: true as const };
}
export async function createUserAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createUser({ name: String(fd.get("name")), email: String(fd.get("email")), password: String(fd.get("password")), roles: fd.getAll("roles").map(String), personId: String(fd.get("personId") ?? "") || undefined });
  if (r.ok) revalidatePath("/hr/users");
  return r;
}
export async function setUserActive(id: string, active: boolean) {
  const s = await requireRole("admin");
  if (id === s.userId) return;
  await db.update(users).set({ active }).where(and(eq(users.id, id), eq(users.companyId, s.companyId)));
  revalidatePath("/hr/users");
}
export async function changePassword(oldPw: string, newPw: string) {
  const s = await requireAccess("dashboard", "r");
  if (newPw.length < 8) return { ok: false as const, error: "كلمة المرور 8 أحرف على الأقل" };
  const [u] = await db.select().from(users).where(eq(users.id, s.userId));
  if (!u || !(await verifyPassword(oldPw, u.passwordHash))) return { ok: false as const, error: "كلمة المرور الحالية غير صحيحة" };
  await db.update(users).set({ passwordHash: await hashPassword(newPw) }).where(eq(users.id, s.userId));
  return { ok: true as const };
}
export async function changePasswordAction(_p: FormState, fd: FormData): Promise<FormState> {
  return changePassword(String(fd.get("old")), String(fd.get("new")));
}

async function otherActiveAdmins(companyId: string, exceptId: string) {
  const rows = await db.select({ id: users.id }).from(users).where(and(eq(users.companyId, companyId), eq(users.role, "admin"), eq(users.active, true), ne(users.id, exceptId)));
  return rows.length;
}
export async function deleteUser(id: string) {
  const s = await requireRole("admin");
  if (id === s.userId) return { ok: false as const, error: "ما تقدر تحذف حسابك" };
  const u = await getUser(id);
  if (!u) return { ok: false as const, error: "المستخدم غير موجود" };
  if (u.role === "admin" && u.active && (await otherActiveAdmins(s.companyId, id)) === 0) return { ok: false as const, error: "ما تقدر تحذف آخر مدير فعّال" };
  await db.update(tasks).set({ assigneeUserId: null }).where(and(eq(tasks.assigneeUserId, id), eq(tasks.companyId, s.companyId)));
  await db.delete(users).where(and(eq(users.id, id), eq(users.companyId, s.companyId)));
  revalidatePath("/hr/users");
  return { ok: true as const };
}
export async function updateUserRoles(id: string, roles: string[], personId?: string) {
  const s = await requireRole("admin");
  const n = normalizeRoles(roles);
  if (!n.ok) return { ok: false as const, error: n.error };
  const [role, ...extra] = n.roles;
  const u = await getUser(id);
  if (!u) return { ok: false as const, error: "المستخدم غير موجود" };
  if (role === "field" && (!personId || !(await personInCompany(s.companyId, personId)))) return { ok: false as const, error: "الحساب الميداني يحتاج شخصاً من الموظفين والمرشدين" };
  if (u.role === "admin" && role !== "admin" && u.active && (await otherActiveAdmins(s.companyId, id)) === 0) return { ok: false as const, error: "لازم يبقى مدير فعّال واحد على الأقل" };
  await db.update(users).set({ role, extraRoles: extra, personId: role === "field" ? personId! : null }).where(and(eq(users.id, id), eq(users.companyId, s.companyId)));
  revalidatePath("/hr/users");
  return { ok: true as const };
}
export async function updateUserRole(id: string, role: Role, personId?: string) { return updateUserRoles(id, [role], personId); }
export async function resetUserPassword(id: string, newPw: string) {
  const s = await requireRole("admin");
  if (newPw.length < 8) return { ok: false as const, error: "كلمة المرور 8 أحرف على الأقل" };
  const r = await db.update(users).set({ passwordHash: await hashPassword(newPw), resetRequestedAt: null }).where(and(eq(users.id, id), eq(users.companyId, s.companyId))).returning({ id: users.id });
  return r.length ? { ok: true as const } : { ok: false as const, error: "المستخدم غير موجود" };
}
export async function updateUserRoleAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  return updateUserRoles(id, fd.getAll("roles").map(String), String(fd.get("personId") ?? "") || undefined);
}
export async function resetUserPasswordAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  return resetUserPassword(id, String(fd.get("password")));
}
