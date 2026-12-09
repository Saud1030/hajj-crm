"use server";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { messages, people } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { toWhatsappNumber } from "@/lib/phone";
import type { FormState } from "@/components/ActionForm";

type Audience = "all" | "employee" | "guide" | "person";

export async function sendMessage(i: { audience: Audience; personId?: string; body: string }) {
  const s = await requireAccess("messages", "w");
  if (!i.body?.trim()) return { ok: false as const, error: "نص الرسالة مطلوب" };
  let ids: string[];
  if (i.audience === "person") {
    if (!i.personId || !(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
    ids = [i.personId];
  } else if (["all", "employee", "guide"].includes(i.audience)) {
    const rows = await db.select({ id: people.id }).from(people).where(
      i.audience === "all"
        ? and(eq(people.companyId, s.companyId), eq(people.status, "active"))
        : and(eq(people.companyId, s.companyId), eq(people.status, "active"), eq(people.kind, i.audience as "employee" | "guide")));
    ids = rows.map((r) => r.id);
  } else return { ok: false as const, error: "الفئة غير صحيحة" };
  if (ids.length === 0) return { ok: false as const, error: "لا يوجد مستلمون" };
  const [m] = await db.insert(messages).values({ companyId: s.companyId, audience: i.audience, body: i.body.trim(), recipientIds: ids, createdBy: s.userId }).returning({ id: messages.id });
  return { ok: true as const, id: m.id, count: ids.length };
}
export async function listMessages() {
  const s = await requireAccess("messages", "r");
  return db.select().from(messages).where(eq(messages.companyId, s.companyId)).orderBy(desc(messages.createdAt));
}
/** Message with its recipients and ready WhatsApp links (recipients without a usable phone get link: null). */
export async function getMessage(id: string) {
  const s = await requireAccess("messages", "r");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [m] = await db.select().from(messages).where(and(eq(messages.id, id), eq(messages.companyId, s.companyId)));
  if (!m) return null;
  const ps = await db.select({ id: people.id, fullName: people.fullName, phone: people.phone }).from(people).where(eq(people.companyId, s.companyId));
  const byId = new Map(ps.map((p) => [p.id, p]));
  const recipients = m.recipientIds.flatMap((rid) => {
    const p = byId.get(rid); if (!p) return [];
    const num = toWhatsappNumber(p.phone);
    return [{ id: p.id, name: p.fullName, phone: p.phone, link: num ? `https://wa.me/${num}?text=${encodeURIComponent(m.body)}` : null }];
  });
  return { ...m, recipients };
}
export async function sendMessageAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await sendMessage({ audience: String(fd.get("audience")) as Audience, personId: String(fd.get("personId") ?? ""), body: String(fd.get("body")) });
  if (r.ok) revalidatePath("/messages");
  return r.ok ? { ok: true } : r;
}
