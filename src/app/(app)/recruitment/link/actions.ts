"use server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { registrationLinks, partnerCompanies, projects } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { normalizeDigits } from "@/lib/normalize";
import type { FormState } from "@/components/ActionForm";

const err = (error: string) => ({ ok: false as const, error });
const parseCap = (v: string) => { const n = Number(normalizeDigits(v)); return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : null; };

export async function listLinks() {
  const s = await requireAccess("recruitment", "r");
  return db.select({ id: registrationLinks.id, token: registrationLinks.token, capacity: registrationLinks.capacity, used: registrationLinks.used, active: registrationLinks.active,
    kind: registrationLinks.kind, partnerCompanyId: registrationLinks.partnerCompanyId, projectId: registrationLinks.projectId, createdAt: registrationLinks.createdAt, partnerName: partnerCompanies.name, projectName: projects.name })
    .from(registrationLinks).leftJoin(partnerCompanies, eq(partnerCompanies.id, registrationLinks.partnerCompanyId)).leftJoin(projects, eq(projects.id, registrationLinks.projectId))
    .where(and(eq(registrationLinks.companyId, s.companyId), eq(registrationLinks.active, true))).orderBy(desc(registrationLinks.createdAt));
}

/** Creates a new link and switches off any older active one, so only one link is live at a time. */
export async function createLink(capacity: number, partnerCompanyId?: string, projectId?: string, kind: "employee" | "guide" = "employee") {
  const s = await requireAccess("recruitment", "w");
  if (!Number.isInteger(capacity) || capacity < 1) return err("العدد غير صالح");
  const ID = /^[0-9a-f-]{36}$/i;
  if (!partnerCompanyId || !ID.test(partnerCompanyId)) return err("اختر الشركة");
  if (!projectId || !ID.test(projectId)) return err("اختر المشروع");
  const [pc] = await db.select({ id: partnerCompanies.id }).from(partnerCompanies).where(and(eq(partnerCompanies.id, partnerCompanyId), eq(partnerCompanies.companyId, s.companyId)));
  if (!pc) return err("الشركة غير موجودة");
  const [pj] = await db.select({ id: projects.id, pc: projects.partnerCompanyId }).from(projects).where(and(eq(projects.id, projectId), eq(projects.companyId, s.companyId)));
  if (!pj) return err("المشروع غير موجود");
  if (pj.pc && pj.pc !== partnerCompanyId) return err("هذا المشروع تابع لشركة أخرى");
  // One live link per company + project; other projects keep their own links.
  await db.update(registrationLinks).set({ active: false }).where(and(eq(registrationLinks.companyId, s.companyId), eq(registrationLinks.active, true), eq(registrationLinks.partnerCompanyId, partnerCompanyId), eq(registrationLinks.projectId, projectId), eq(registrationLinks.kind, kind)));
  const token = randomBytes(12).toString("base64url");
  await db.insert(registrationLinks).values({ companyId: s.companyId, token, capacity, partnerCompanyId, projectId, kind });
  return { ok: true as const, token };
}

export async function setLinkActive(id: string, active: boolean) {
  const s = await requireAccess("recruitment", "w");
  if (active) {
    const [l] = await db.select().from(registrationLinks).where(and(eq(registrationLinks.id, id), eq(registrationLinks.companyId, s.companyId)));
    if (l) await db.update(registrationLinks).set({ active: false }).where(and(eq(registrationLinks.companyId, s.companyId), eq(registrationLinks.active, true), eq(registrationLinks.kind, l.kind),
      l.partnerCompanyId ? eq(registrationLinks.partnerCompanyId, l.partnerCompanyId) : isNull(registrationLinks.partnerCompanyId),
      l.projectId ? eq(registrationLinks.projectId, l.projectId) : isNull(registrationLinks.projectId)));
  }
  await db.update(registrationLinks).set({ active }).where(and(eq(registrationLinks.id, id), eq(registrationLinks.companyId, s.companyId)));
  revalidatePath("/recruitment/link");
}

export async function setLinkCapacity(id: string, capacity: number) {
  const s = await requireAccess("recruitment", "w");
  const [l] = await db.select().from(registrationLinks).where(and(eq(registrationLinks.id, id), eq(registrationLinks.companyId, s.companyId)));
  if (!l) return err("الرابط غير موجود");
  if (!Number.isInteger(capacity) || capacity < l.used) return err("العدد لا يمكن أن يكون أقل من المسجّلين");
  await db.update(registrationLinks).set({ capacity }).where(eq(registrationLinks.id, id));
  return { ok: true as const };
}

export async function createLinkAction(_p: FormState, fd: FormData): Promise<FormState> {
  const n = parseCap(String(fd.get("capacity") ?? ""));
  if (!n) return err("أدخل عدداً صحيحاً");
  const r = await createLink(n, String(fd.get("partnerCompanyId") ?? ""), String(fd.get("projectId") ?? ""), fd.get("kind") === "guide" ? "guide" : "employee");
  if (r.ok) revalidatePath("/recruitment/link");
  return r;
}
export async function setCapacityAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const n = parseCap(String(fd.get("capacity") ?? ""));
  if (!n) return err("أدخل عدداً صحيحاً");
  const r = await setLinkCapacity(id, n);
  if (r.ok) revalidatePath("/recruitment/link");
  return r;
}
export async function deleteLink(id: string) {
  const s = await requireAccess("recruitment", "w");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await db.delete(registrationLinks).where(and(eq(registrationLinks.id, id), eq(registrationLinks.companyId, s.companyId)));
  revalidatePath("/recruitment/link");
}
export async function deleteLinkForm(id: string) { await deleteLink(id); }
