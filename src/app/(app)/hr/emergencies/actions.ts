"use server";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { emergencies, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import type { FormState } from "@/components/ActionForm";

export async function addEmergency(i: { personId: string; type: string; date: string; description?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.type?.trim() || !i.date) return { ok: false as const, error: "النوع والتاريخ مطلوبان" };
  await db.insert(emergencies).values({ companyId: s.companyId, personId: i.personId, type: i.type.trim(), date: i.date, description: i.description || null });
  return { ok: true as const };
}
export async function closeEmergency(id: string) {
  const s = await requireRole("admin", "data_entry");
  await db.update(emergencies).set({ status: "closed" }).where(and(eq(emergencies.id, id), eq(emergencies.companyId, s.companyId)));
  revalidatePath("/hr/emergencies");
}
export async function listEmergencies() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: emergencies.id, type: emergencies.type, date: emergencies.date, description: emergencies.description, status: emergencies.status, personName: people.fullName })
    .from(emergencies).innerJoin(people, eq(people.id, emergencies.personId)).where(eq(emergencies.companyId, s.companyId)).orderBy(desc(emergencies.date));
}
export async function addEmergencyAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addEmergency({ personId: String(fd.get("personId")), type: String(fd.get("type")), date: String(fd.get("date")), description: String(fd.get("description") ?? "") });
  if (r.ok) revalidatePath("/hr/emergencies");
  return r;
}
