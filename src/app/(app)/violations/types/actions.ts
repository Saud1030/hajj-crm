"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { fineTypes } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import type { FormState } from "@/components/ActionForm";

export async function addFineType(i: { name: string; defaultAmount?: string }) {
  const s = await requireRole("admin");
  const amt = i.defaultAmount ? Number(i.defaultAmount) : 0;
  if (!i.name?.trim()) return { ok: false as const, error: "الاسم مطلوب" };
  if (!Number.isFinite(amt) || amt < 0) return { ok: false as const, error: "المبلغ غير صحيح" };
  await db.insert(fineTypes).values({ companyId: s.companyId, name: i.name.trim(), defaultAmount: String(amt) });
  return { ok: true as const };
}
export async function listFineTypes() {
  const s = await requireAccess("violations", "r");
  return db.select().from(fineTypes).where(eq(fineTypes.companyId, s.companyId)).orderBy(fineTypes.name);
}
export async function deleteFineType(id: string) {
  const s = await requireRole("admin");
  await db.delete(fineTypes).where(and(eq(fineTypes.id, id), eq(fineTypes.companyId, s.companyId)));
  revalidatePath("/violations/types");
}
export async function addFineTypeAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addFineType({ name: String(fd.get("name")), defaultAmount: String(fd.get("defaultAmount") ?? "") });
  if (r.ok) revalidatePath("/violations/types");
  return r;
}
