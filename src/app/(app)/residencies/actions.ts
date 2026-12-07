"use server";
import { and, eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { residencies, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { normalizeDigits } from "@/lib/normalize";
import { expiryStatus, todayInRiyadh } from "@/lib/expiry";
import type { FormState } from "@/components/ActionForm";

export async function addResidency(i: { personId: string; number: string; expiryDate: string; docUrl?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  const number = normalizeDigits(i.number ?? "");
  if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(i.expiryDate ?? "")) return { ok: false as const, error: "رقم الإقامة وتاريخ الانتهاء مطلوبان" };
  await db.insert(residencies).values({ companyId: s.companyId, personId: i.personId, number, expiryDate: i.expiryDate, docUrl: i.docUrl || null });
  return { ok: true as const };
}
export async function listResidencies(today = todayInRiyadh()) {
  const s = await requireRole("admin", "data_entry");
  const rows = await db.select({ id: residencies.id, number: residencies.number, expiryDate: residencies.expiryDate, docUrl: residencies.docUrl, personName: people.fullName })
    .from(residencies).innerJoin(people, eq(people.id, residencies.personId))
    .where(eq(residencies.companyId, s.companyId)).orderBy(asc(residencies.expiryDate));
  return rows.map((r) => ({ ...r, status: expiryStatus(r.expiryDate, today) }));
}
export async function listExpiring(today = todayInRiyadh()) {
  return (await listResidencies(today)).filter((r) => r.status !== "valid");
}
export async function deleteResidency(id: string) {
  const s = await requireRole("admin");
  await db.delete(residencies).where(and(eq(residencies.id, id), eq(residencies.companyId, s.companyId)));
  revalidatePath("/residencies");
}
export async function addResidencyAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addResidency({ personId: String(fd.get("personId")), number: String(fd.get("number")), expiryDate: String(fd.get("expiryDate")), docUrl: String(fd.get("docUrl") ?? "") });
  if (r.ok) revalidatePath("/residencies");
  return r;
}
