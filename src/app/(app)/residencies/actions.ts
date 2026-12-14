"use server";
import { and, eq, asc, desc, isNull, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { residencies, people, applicants } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { normalizeDigits } from "@/lib/normalize";
import { expiryStatus, todayInRiyadh } from "@/lib/expiry";
import type { FormState } from "@/components/ActionForm";

export async function addResidency(i: { personId: string; number: string; expiryDate: string; docUrl?: string }) {
  const s = await requireAccess("residencies", "w");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  const number = normalizeDigits(i.number ?? "");
  if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(i.expiryDate ?? "")) return { ok: false as const, error: "رقم الإقامة وتاريخ الانتهاء مطلوبان" };
  await db.insert(residencies).values({ companyId: s.companyId, personId: i.personId, number, expiryDate: i.expiryDate, docUrl: i.docUrl || null });
  return { ok: true as const };
}
export async function listResidencies(today = todayInRiyadh()) {
  const s = await requireAccess("residencies", "r");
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

export async function restrictResidency(id: string, reason: string, date = todayInRiyadh()) {
  const s = await requireAccess("residencies", "w");
  if (!reason?.trim()) return { ok: false as const, error: "سبب التقييد مطلوب" };
  const [r] = await db.select({ id: residencies.id }).from(residencies).where(and(eq(residencies.id, id), eq(residencies.companyId, s.companyId)));
  if (!r) return { ok: false as const, error: "الإقامة غير موجودة" };
  await db.update(residencies).set({ restrictedAt: date, restrictionReason: reason.trim() }).where(eq(residencies.id, id));
  return { ok: true as const };
}
export async function liftRestriction(id: string) {
  const s = await requireAccess("residencies", "w");
  await db.update(residencies).set({ restrictedAt: null, restrictionReason: null }).where(and(eq(residencies.id, id), eq(residencies.companyId, s.companyId)));
  revalidatePath("/residencies/restricted");
}
export async function listRestricted() {
  const s = await requireAccess("residencies", "r");
  return db.select({ id: residencies.id, number: residencies.number, restrictedAt: residencies.restrictedAt, reason: residencies.restrictionReason, personName: people.fullName })
    .from(residencies).innerJoin(people, eq(people.id, residencies.personId))
    .where(and(eq(residencies.companyId, s.companyId), isNotNull(residencies.restrictedAt))).orderBy(desc(residencies.restrictedAt));
}
export async function listUnrestricted() {
  const s = await requireAccess("residencies", "r");
  return db.select({ id: residencies.id, number: residencies.number, personName: people.fullName })
    .from(residencies).innerJoin(people, eq(people.id, residencies.personId))
    .where(and(eq(residencies.companyId, s.companyId), isNull(residencies.restrictedAt)));
}
export async function restrictResidencyAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await restrictResidency(String(fd.get("residencyId")), String(fd.get("reason")));
  if (r.ok) revalidatePath("/residencies/restricted");
  return r;
}

/** People with the ID data used to pre-fill the residency form (ID number, ID expiry from the hiring record, ID photo). */
export async function listPeopleForResidency() {
  const s = await requireAccess("residencies", "w");
  const rows = await db.select({ id: people.id, name: people.fullName, nationalId: people.nationalId, idPhotoUrl: people.idPhotoUrl, appExpiry: applicants.idExpiry, createdAt: people.createdAt })
    .from(people).leftJoin(applicants, and(eq(applicants.personId, people.id), eq(applicants.companyId, s.companyId)))
    .where(eq(people.companyId, s.companyId)).orderBy(desc(people.createdAt));
  const out = new Map<string, { id: string; name: string; nationalId: string; idExpiry: string | null; idPhotoUrl: string | null }>();
  for (const r of rows) {
    const cur = out.get(r.id);
    if (!cur) out.set(r.id, { id: r.id, name: r.name, nationalId: r.nationalId, idExpiry: r.appExpiry, idPhotoUrl: r.idPhotoUrl });
    else if (!cur.idExpiry && r.appExpiry) cur.idExpiry = r.appExpiry;
  }
  return [...out.values()];
}
