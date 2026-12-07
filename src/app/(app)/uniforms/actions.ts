"use server";
import { and, eq, desc, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { uniforms, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { todayInRiyadh } from "@/lib/expiry";
import { buildOfficeReport } from "@/lib/uniform-report";
import type { FormState } from "@/components/ActionForm";

export async function issueUniform(i: { personId: string; item: string; size?: string; issuedAt?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.item?.trim()) return { ok: false as const, error: "الصنف مطلوب" };
  await db.insert(uniforms).values({ companyId: s.companyId, personId: i.personId, item: i.item.trim(), size: i.size || null, issuedAt: i.issuedAt || todayInRiyadh() });
  return { ok: true as const };
}
export async function returnUniform(id: string) {
  const s = await requireRole("admin", "data_entry");
  const [u] = await db.select().from(uniforms).where(and(eq(uniforms.id, id), eq(uniforms.companyId, s.companyId)));
  if (!u) return { ok: false as const, error: "غير موجود" };
  if (u.returnedAt) return { ok: false as const, error: "تم الاستلام مسبقاً" };
  await db.update(uniforms).set({ returnedAt: todayInRiyadh() }).where(eq(uniforms.id, id));
  revalidatePath("/uniforms");
  return { ok: true as const };
}
/** Marks an ordered uniform as printed (once). */
export async function markPrinted(id: string) {
  const s = await requireRole("admin", "data_entry");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, error: "غير موجود" };
  const got = await db.update(uniforms).set({ printedAt: todayInRiyadh() })
    .where(and(eq(uniforms.id, id), eq(uniforms.companyId, s.companyId), isNull(uniforms.printedAt))).returning({ id: uniforms.id });
  revalidatePath("/uniforms"); revalidatePath("/uniforms/office-report");
  return got.length ? { ok: true as const } : { ok: false as const, error: "غير موجود أو مطبوع مسبقاً" };
}
export async function markPrintedForm(id: string) { await markPrinted(id); }
/** Per title and size: how many uniforms are required (ordered) and how many are printed. */
export async function uniformOfficeReport() {
  const s = await requireRole("admin", "data_entry");
  const rows = await db.select({ size: uniforms.size, printedAt: uniforms.printedAt, title: people.title })
    .from(uniforms).innerJoin(people, eq(people.id, uniforms.personId)).where(eq(uniforms.companyId, s.companyId));
  return buildOfficeReport(rows.map((r) => ({ title: r.title, size: r.size, printed: !!r.printedAt })));
}
export async function listUniforms() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: uniforms.id, item: uniforms.item, size: uniforms.size, issuedAt: uniforms.issuedAt, returnedAt: uniforms.returnedAt, printedAt: uniforms.printedAt, personName: people.fullName })
    .from(uniforms).innerJoin(people, eq(people.id, uniforms.personId)).where(eq(uniforms.companyId, s.companyId)).orderBy(desc(uniforms.issuedAt));
}
export async function issueUniformAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await issueUniform({ personId: String(fd.get("personId")), item: String(fd.get("item")), size: String(fd.get("size") ?? ""), issuedAt: String(fd.get("issuedAt") ?? "") });
  if (r.ok) revalidatePath("/uniforms");
  return r;
}
export async function returnUniformForm(id: string) { await returnUniform(id); }

/** Consolidated report: per item and size, how many were issued, returned and are still held. */
export async function uniformSummary() {
  const rows = await listUniforms();
  const m = new Map<string, { item: string; size: string; issued: number; returned: number }>();
  for (const u of rows) {
    const k = `${u.item}|${u.size ?? ""}`;
    const e = m.get(k) ?? { item: u.item, size: u.size ?? "—", issued: 0, returned: 0 };
    e.issued++; if (u.returnedAt) e.returned++;
    m.set(k, e);
  }
  return [...m.values()].map((e) => ({ ...e, outstanding: e.issued - e.returned })).sort((a, b) => a.item.localeCompare(b.item, "ar") || a.size.localeCompare(b.size));
}
