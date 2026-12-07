"use server";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contracts, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function addContract(i: { personId: string; startDate: string; endDate: string; salary?: string; docUrl?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.startDate || !i.endDate || i.endDate < i.startDate) return { ok: false as const, error: "تاريخ النهاية يجب أن يكون بعد البداية" };
  const salary = i.salary ? Number(i.salary) : null;
  if (salary !== null && (!Number.isFinite(salary) || salary < 0)) return { ok: false as const, error: "الراتب غير صحيح" };
  await db.insert(contracts).values({ companyId: s.companyId, personId: i.personId, startDate: i.startDate, endDate: i.endDate, salary: salary === null ? null : String(salary), docUrl: i.docUrl || null });
  return { ok: true as const };
}
export async function listContracts() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: contracts.id, startDate: contracts.startDate, endDate: contracts.endDate, salary: contracts.salary, docUrl: contracts.docUrl, personName: people.fullName })
    .from(contracts).innerJoin(people, eq(people.id, contracts.personId)).where(eq(contracts.companyId, s.companyId)).orderBy(desc(contracts.startDate));
}
export async function addContractAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addContract({ personId: String(fd.get("personId")), startDate: String(fd.get("startDate")), endDate: String(fd.get("endDate")), salary: String(fd.get("salary") ?? ""), docUrl: String(fd.get("docUrl") ?? "") });
  if (r.ok) revalidatePath("/hr/contracts");
  return r;
}
