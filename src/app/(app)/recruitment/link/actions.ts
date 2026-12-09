"use server";
import { and, desc, eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { registrationLinks } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { normalizeDigits } from "@/lib/normalize";
import type { FormState } from "@/components/ActionForm";

const err = (error: string) => ({ ok: false as const, error });
const parseCap = (v: string) => { const n = Number(normalizeDigits(v)); return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : null; };

export async function listLinks() {
  const s = await requireAccess("recruitment", "r");
  return db.select().from(registrationLinks).where(eq(registrationLinks.companyId, s.companyId)).orderBy(desc(registrationLinks.createdAt));
}

/** Creates a new link and switches off any older active one, so only one link is live at a time. */
export async function createLink(capacity: number) {
  const s = await requireAccess("recruitment", "w");
  if (!Number.isInteger(capacity) || capacity < 1) return err("العدد غير صالح");
  await db.update(registrationLinks).set({ active: false }).where(and(eq(registrationLinks.companyId, s.companyId), eq(registrationLinks.active, true)));
  const token = randomBytes(12).toString("base64url");
  await db.insert(registrationLinks).values({ companyId: s.companyId, token, capacity });
  return { ok: true as const, token };
}

export async function setLinkActive(id: string, active: boolean) {
  const s = await requireAccess("recruitment", "w");
  if (active) await db.update(registrationLinks).set({ active: false }).where(and(eq(registrationLinks.companyId, s.companyId), eq(registrationLinks.active, true)));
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
  const r = await createLink(n);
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
export async function toggleLink(id: string, active: boolean) { await setLinkActive(id, active); }
