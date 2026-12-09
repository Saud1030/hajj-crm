import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { applicants, people } from "@/db/schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const cardNo = (id: string) => `MH-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
const DEAD = ["rejected", "terminated", "resigned", "ended"] as const;

/** Public, minimal card data (no ID number, no phone). The unguessable id in the link is the access key. */
export async function getCard(id: string) {
  if (!UUID.test(id)) return null;
  const [a] = await db.select({ id: applicants.id, fullName: applicants.fullName, kind: applicants.kind, profession: applicants.profession, status: applicants.status, photoUrl: applicants.photoUrl, createdAt: applicants.createdAt })
    .from(applicants).where(eq(applicants.id, id));
  if (!a) return null;
  return { ...a, no: cardNo(a.id), valid: !(DEAD as readonly string[]).includes(a.status) };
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
