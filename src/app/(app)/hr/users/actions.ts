"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { personInCompany } from "@/lib/ownership";
import { requireRole } from "@/lib/guard";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { FormState } from "@/components/ActionForm";

export async function listUsers() {
  const s = await requireRole("admin");
  return db.select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active }).from(users).where(eq(users.companyId, s.companyId));
}
export async function createUser(input: { name: string; email: string; password: string; role: "admin" | "data_entry" | "field"; personId?: string }) {
  const s = await requireRole("admin");
  const email = input.email.trim().toLowerCase();
  if (!email || input.password.length < 8) return { ok: false as const, error: "البريد مطلوب وكلمة المرور 8 أحرف على الأقل" };
  if (input.role === "field" && (!input.personId || !(await personInCompany(s.companyId, input.personId)))) return { ok: false as const, error: "الحساب الميداني يحتاج شخصاً من الموظفين والمرشدين" };
  const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (dup) return { ok: false as const, error: "هذا البريد مسجل مسبقاً" };
  await db.insert(users).values({ companyId: s.companyId, name: input.name.trim(), email, passwordHash: await hashPassword(input.password), role: input.role, personId: input.role === "field" ? input.personId : null });
  return { ok: true as const };
}
export async function createUserAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createUser({ name: String(fd.get("name")), email: String(fd.get("email")), password: String(fd.get("password")), role: fd.get("role") === "admin" ? "admin" : fd.get("role") === "field" ? "field" : "data_entry", personId: String(fd.get("personId") ?? "") || undefined });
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
  const s = await requireRole("admin", "data_entry");
  if (newPw.length < 8) return { ok: false as const, error: "كلمة المرور 8 أحرف على الأقل" };
  const [u] = await db.select().from(users).where(eq(users.id, s.userId));
  if (!u || !(await verifyPassword(oldPw, u.passwordHash))) return { ok: false as const, error: "كلمة المرور الحالية غير صحيحة" };
  await db.update(users).set({ passwordHash: await hashPassword(newPw) }).where(eq(users.id, s.userId));
  return { ok: true as const };
}
export async function changePasswordAction(_p: FormState, fd: FormData): Promise<FormState> {
  return changePassword(String(fd.get("old")), String(fd.get("new")));
}
