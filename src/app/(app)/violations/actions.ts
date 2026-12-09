"use server";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { violations, people, fineTypes } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function addViolation(i: { personId: string; date: string; description: string; penaltyAmount?: string; fineTypeId?: string }) {
  const s = await requireAccess("violations", "w");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  let amt = i.penaltyAmount ? Number(i.penaltyAmount) : 0;
  if (i.fineTypeId) {
    const [ft] = /^[0-9a-f-]{36}$/i.test(i.fineTypeId) ? await db.select().from(fineTypes).where(and(eq(fineTypes.id, i.fineTypeId), eq(fineTypes.companyId, s.companyId))) : [];
    if (!ft) return { ok: false as const, error: "نوع الغرامة غير موجود" };
    if (!i.penaltyAmount) amt = Number(ft.defaultAmount);
  }
  if (!Number.isFinite(amt) || amt < 0) return { ok: false as const, error: "قيمة الجزاء غير صحيحة" };
  if (!i.description?.trim() || !i.date) return { ok: false as const, error: "الوصف والتاريخ مطلوبان" };
  await db.insert(violations).values({ companyId: s.companyId, personId: i.personId, date: i.date, description: i.description.trim(), penaltyAmount: String(amt), fineTypeId: i.fineTypeId || null });
  return { ok: true as const };
}
export async function deleteViolation(id: string) {
  const s = await requireRole("admin");
  await db.delete(violations).where(and(eq(violations.id, id), eq(violations.companyId, s.companyId)));
  revalidatePath("/violations");
}
export async function listViolations() {
  const s = await requireAccess("violations", "r");
  return db.select({ id: violations.id, date: violations.date, description: violations.description, penaltyAmount: violations.penaltyAmount, personName: people.fullName, fineTypeName: fineTypes.name })
    .from(violations).innerJoin(people, eq(people.id, violations.personId)).leftJoin(fineTypes, eq(fineTypes.id, violations.fineTypeId)).where(eq(violations.companyId, s.companyId)).orderBy(desc(violations.date));
}
export async function addViolationAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addViolation({ personId: String(fd.get("personId")), date: String(fd.get("date")), description: String(fd.get("description")), penaltyAmount: String(fd.get("penaltyAmount") ?? ""), fineTypeId: String(fd.get("fineTypeId") ?? "") || undefined });
  if (r.ok) revalidatePath("/violations");
  return r;
}
