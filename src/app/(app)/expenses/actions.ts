"use server";
import { and, eq, desc, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { expenses, people, projects } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, projectInCompany } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function addExpense(i: { personId?: string; projectId?: string; amount: string; date: string; category?: string; description?: string }) {
  const s = await requireRole("admin", "data_entry");
  const amt = Number(i.amount);
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false as const, error: "المبلغ يجب أن يكون أكبر من صفر" };
  if (!i.personId && !i.projectId) return { ok: false as const, error: "اختر شخصاً أو مشروعاً" };
  if (!i.date) return { ok: false as const, error: "التاريخ مطلوب" };
  if (i.personId && !(await personInCompany(s.companyId, i.personId))) return { ok: false as const, error: "الشخص غير موجود" };
  if (i.projectId && !(await projectInCompany(s.companyId, i.projectId))) return { ok: false as const, error: "المشروع غير موجود" };
  await db.insert(expenses).values({ companyId: s.companyId, personId: i.personId || null, projectId: i.projectId || null, amount: String(amt), date: i.date, category: i.category || null, description: i.description || null });
  return { ok: true as const };
}
export async function listExpenses() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: expenses.id, amount: expenses.amount, date: expenses.date, category: expenses.category, description: expenses.description, personName: people.fullName, projectName: projects.name })
    .from(expenses).leftJoin(people, eq(people.id, expenses.personId)).leftJoin(projects, eq(projects.id, expenses.projectId))
    .where(eq(expenses.companyId, s.companyId)).orderBy(desc(expenses.date));
}
export async function totalsByProject() {
  const s = await requireRole("admin", "data_entry");
  const rows = await db.select({ projectId: expenses.projectId, total: sql<string>`sum(${expenses.amount})` }).from(expenses)
    .where(and(eq(expenses.companyId, s.companyId))).groupBy(expenses.projectId);
  return rows.filter((r) => r.projectId).map((r) => ({ projectId: r.projectId as string, total: Number(r.total) }));
}
export async function addExpenseAction(_p: FormState, fd: FormData): Promise<FormState> {
  const g = (k: string) => String(fd.get(k) ?? "");
  const r = await addExpense({ personId: g("personId"), projectId: g("projectId"), amount: g("amount"), date: g("date"), category: g("category"), description: g("description") });
  if (r.ok) revalidatePath("/expenses");
  return r;
}
