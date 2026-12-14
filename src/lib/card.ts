import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { applicants, people, projects, projectAssignments, departments, vehicles } from "@/db/schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const cardNo = (id: string) => `MH-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
const DEAD = ["rejected", "terminated", "resigned", "ended"] as const;

/** Public, minimal card data (no ID number, no phone). The unguessable id in the link is the access key. */
export async function getCard(id: string) {
  if (!UUID.test(id)) return null;
  const [a] = await db.select({ id: applicants.id, fullName: applicants.fullName, kind: applicants.kind, profession: applicants.profession, status: applicants.status, photoUrl: applicants.photoUrl, createdAt: applicants.createdAt, companyId: applicants.companyId, personId: applicants.personId, fieldDate: applicants.fieldDate, fieldTime: applicants.fieldTime, fieldPlace: applicants.fieldPlace })
    .from(applicants).where(eq(applicants.id, id));
  if (!a) return null;
  const [x] = a.personId ? await cardExtras(a.companyId, [a.personId]) : [];
  return { ...a, no: cardNo(a.id), valid: !(DEAD as readonly string[]).includes(a.status), project: x?.project ?? null, department: x?.department ?? null, vehicle: x?.vehicle ?? null };
}

export type CardExtras = { personId: string; project: string | null; department: string | null; vehicle: string | null };
/** Project / department / vehicle shown on the card, in bulk (a few queries for any number of people). */
export async function cardExtras(companyId: string, personIds: string[]): Promise<CardExtras[]> {
  if (!personIds.length) return [];
  const [pr, ppl, vh] = await Promise.all([
    db.select({ personId: projectAssignments.personId, name: projects.name, status: projects.status }).from(projectAssignments)
      .innerJoin(projects, eq(projects.id, projectAssignments.projectId)).where(and(eq(projectAssignments.companyId, companyId), inArray(projectAssignments.personId, personIds))),
    db.select({ id: people.id, dep: departments.name }).from(people).leftJoin(departments, eq(departments.id, people.departmentId)).where(and(eq(people.companyId, companyId), inArray(people.id, personIds))),
    db.select({ personId: vehicles.currentPersonId, plate: vehicles.plate, kind: vehicles.kind }).from(vehicles).where(and(eq(vehicles.companyId, companyId), inArray(vehicles.currentPersonId, personIds))),
  ]);
  return personIds.map((id) => {
    const mine = pr.filter((r) => r.personId === id);
    const proj = mine.find((r) => r.status === "active") ?? mine[0];
    const v = vh.find((r) => r.personId === id);
    return { personId: id, project: proj?.name ?? null, department: ppl.find((r) => r.id === id)?.dep ?? null, vehicle: v ? `${v.kind} ${v.plate}` : null };
  });
}

/** Extra details for signed-in staff of the same company (ID number, phone, nationality, linked employee file). */
export async function getCardStaffInfo(id: string, companyId: string) {
  if (!UUID.test(id)) return null;
  const [a] = await db.select({ nationalId: applicants.nationalId, phone: applicants.phone, nationality: applicants.nationality, status: applicants.status, personId: applicants.personId, createdAt: applicants.createdAt })
    .from(applicants).where(and(eq(applicants.id, id), eq(applicants.companyId, companyId)));
  if (!a) return null;
  const [p] = a.personId ? await db.select({ title: people.title }).from(people).where(and(eq(people.id, a.personId), eq(people.companyId, companyId))) : [];
  return { ...a, title: p?.title ?? null };
}
