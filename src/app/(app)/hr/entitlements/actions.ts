"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { entitlements, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function addEntitlement(i: { personId: string; item: string; amount?: string; notes?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.item?.trim()) return { ok: false as const, error: "البند مطلوب" };
  const amount = i.amount ? Number(i.amount) : null;
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return { ok: false as const, error: "المبلغ غير صحيح" };
  await db.insert(entitlements).values({ companyId: s.companyId, personId: i.personId, item: i.item.trim(), amount: amount === null ? null : String(amount), notes: i.notes || null });
  return { ok: true as const };
}
export async function listEntitlements() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: entitlements.id, item: entitlements.item, amount: entitlements.amount, notes: entitlements.notes, personName: people.fullName })
    .from(entitlements).innerJoin(people, eq(people.id, entitlements.personId)).where(eq(entitlements.companyId, s.companyId));
}
export async function addEntitlementAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addEntitlement({ personId: String(fd.get("personId")), item: String(fd.get("item")), amount: String(fd.get("amount") ?? ""), notes: String(fd.get("notes") ?? "") });
  if (r.ok) revalidatePath("/hr/entitlements");
  return r;
}
