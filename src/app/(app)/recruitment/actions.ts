"use server";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { applicants } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { normalizeDigits } from "@/lib/normalize";
import { createPerson } from "../people/actions";
import type { FormState } from "@/components/ActionForm";

export async function addApplicant(i: { fullName: string; phone?: string; kind: "employee" | "guide" }) {
  const s = await requireRole("admin", "data_entry");
  if (!i.fullName?.trim()) return { ok: false as const, error: "الاسم مطلوب" };
  await db.insert(applicants).values({ companyId: s.companyId, fullName: i.fullName.trim(), phone: i.phone ? normalizeDigits(i.phone) : null, kind: i.kind === "guide" ? "guide" : "employee" });
  return { ok: true as const };
}
export async function listApplicants() {
  const s = await requireRole("admin", "data_entry");
  return db.select().from(applicants).where(eq(applicants.companyId, s.companyId)).orderBy(desc(applicants.createdAt));
}
export async function setApplicantStatus(id: string, status: "accepted" | "rejected") {
  const s = await requireRole("admin", "data_entry");
  await db.update(applicants).set({ status }).where(and(eq(applicants.id, id), eq(applicants.companyId, s.companyId), eq(applicants.status, "new")));
  revalidatePath("/recruitment");
}
/** Turns an accepted applicant into a person; the national id is supplied at conversion. */
export async function convertApplicant(id: string, nationalId: string) {
  const s = await requireRole("admin", "data_entry");
  const [a] = await db.select().from(applicants).where(and(eq(applicants.id, id), eq(applicants.companyId, s.companyId)));
  if (!a) return { ok: false as const, error: "المتقدم غير موجود" };
  if (a.status !== "accepted") return { ok: false as const, error: "يجب قبول المتقدم أولاً" };
  if (a.personId) return { ok: false as const, error: "تم تحويله مسبقاً" };
  const r = await createPerson({ kind: a.kind, fullName: a.fullName, nationalId, phone: a.phone ?? undefined });
  if (!r.ok) return r;
  await db.update(applicants).set({ personId: r.id }).where(eq(applicants.id, id));
  return { ok: true as const, personId: r.id };
}
export async function addApplicantAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addApplicant({ fullName: String(fd.get("fullName")), phone: String(fd.get("phone") ?? ""), kind: fd.get("kind") === "guide" ? "guide" : "employee" });
  if (r.ok) revalidatePath("/recruitment");
  return r;
}
export async function convertApplicantAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await convertApplicant(id, String(fd.get("nationalId") ?? ""));
  if (r.ok) { revalidatePath("/recruitment"); revalidatePath("/people"); }
  return r.ok ? { ok: true } : r;
}
