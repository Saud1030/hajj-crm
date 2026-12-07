import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { people, projects } from "@/db/schema";

/** True when the person belongs to the company. Guards every insert that references a person. */
export async function personInCompany(companyId: string, personId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(personId)) return false;
  const [p] = await db.select({ id: people.id }).from(people).where(and(eq(people.id, personId), eq(people.companyId, companyId)));
  return !!p;
}
export async function projectInCompany(companyId: string, projectId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return false;
  const [p] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.id, projectId), eq(projects.companyId, companyId)));
  return !!p;
}
export const NO_PERSON = { ok: false as const, error: "الشخص غير موجود" };
