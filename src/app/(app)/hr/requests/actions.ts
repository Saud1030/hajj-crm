"use server";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { accountRequests, users } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

const err = (error: string) => ({ ok: false as const, error });

export async function listRequests() {
  const s = await requireRole("admin");
  return db.select({ id: accountRequests.id, name: accountRequests.name, email: accountRequests.email, phone: accountRequests.phone, status: accountRequests.status, createdAt: accountRequests.createdAt })
    .from(accountRequests).where(eq(accountRequests.companyId, s.companyId)).orderBy(desc(accountRequests.createdAt));
}

/** Approving creates the user from the stored hash, with the role the admin picks. */
export async function approveRequest(id: string, role: "admin" | "data_entry" | "field", personId?: string) {
  const s = await requireRole("admin");
  if (!["admin", "data_entry", "field"].includes(role)) return err("الدور غير صحيح");
  const [r] = await db.select().from(accountRequests).where(and(eq(accountRequests.id, id), eq(accountRequests.companyId, s.companyId)));
  if (!r) return err("الطلب غير موجود");
  if (r.status !== "pending") return err("تمت معالجة الطلب مسبقاً");
  if (role === "field" && (!personId || !(await personInCompany(s.companyId, personId)))) return err("الحساب الميداني يحتاج شخصاً من الموظفين والمرشدين");
  const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.email, r.email));
  if (dup) return err("هذا البريد لديه حساب بالفعل");
  const [claimed] = await db.update(accountRequests).set({ status: "approved" }).where(and(eq(accountRequests.id, id), eq(accountRequests.status, "pending"))).returning({ id: accountRequests.id });
  if (!claimed) return err("تمت معالجة الطلب مسبقاً");
  await db.insert(users).values({ companyId: s.companyId, name: r.name, email: r.email, passwordHash: r.passwordHash, role, personId: role === "field" ? personId : null });
  return { ok: true as const };
}

export async function rejectRequest(id: string) {
  const s = await requireRole("admin");
  await db.update(accountRequests).set({ status: "rejected" }).where(and(eq(accountRequests.id, id), eq(accountRequests.companyId, s.companyId), eq(accountRequests.status, "pending")));
  revalidatePath("/hr/requests");
}

export async function approveRequestAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const role = fd.get("role") === "admin" ? "admin" : fd.get("role") === "field" ? "field" : "data_entry";
  const r = await approveRequest(id, role, String(fd.get("personId") ?? "") || undefined);
  if (r.ok) revalidatePath("/hr/requests");
  return r;
}
