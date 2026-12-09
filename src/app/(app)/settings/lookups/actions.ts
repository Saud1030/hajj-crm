"use server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lookups } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";

type Kind = "country" | "city" | "nationality" | "expense_category" | "title";

export async function listLookups(kind: Kind) {
  const s = await requireAccess("settings", "r");
  return db.select({ id: lookups.id, name: lookups.name }).from(lookups)
    .where(and(eq(lookups.companyId, s.companyId), eq(lookups.kind, kind))).orderBy(lookups.name);
}
export async function addLookup(kind: Kind, name: string) {
  const s = await requireRole("admin");
  const n = name.trim();
  if (!n) return { ok: false as const, error: "الاسم مطلوب" };
  const [dup] = await db.select({ id: lookups.id }).from(lookups).where(and(eq(lookups.companyId, s.companyId), eq(lookups.kind, kind), eq(lookups.name, n)));
  if (dup) return { ok: false as const, error: "موجود مسبقاً" };
  await db.insert(lookups).values({ companyId: s.companyId, kind, name: n });
  return { ok: true as const };
}
export async function deleteLookup(id: string) {
  const s = await requireRole("admin");
  await db.delete(lookups).where(and(eq(lookups.id, id), eq(lookups.companyId, s.companyId)));
}
