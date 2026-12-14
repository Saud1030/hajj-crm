import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { applicants, people, registrationLinks, lookups } from "@/db/schema";
import { normalizeDigits } from "./normalize";
import { ownFileUrl } from "./files";
import { saudiIdValid } from "./idscan";
import { todayInRiyadh } from "./expiry";

const err = (error: string) => ({ ok: false as const, error });
const isoDate = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) && !Number.isNaN(Date.parse(v.trim())) ? v.trim() : null);
const blank = (v?: string) => (v && v.trim() ? v.trim() : null);

export type JoinInput = { fullName: string; phone: string; kind: "employee" | "guide"; nationalId: string; nationality?: string; profession?: string; birthDate?: string; idExpiry?: string; photoUrl?: string; idPhotoUrl?: string };

export async function linkByToken(token: string) {
  if (!/^[\w-]{8,64}$/.test(token)) return null;
  const [l] = await db.select().from(registrationLinks).where(eq(registrationLinks.token, token));
  return l ?? null;
}

/** Why a link cannot take registrations right now, or null when it is open. */
export const linkClosedReason = (l: { active: boolean; used: number; capacity: number } | null) =>
  !l || !l.active ? "الرابط غير صالح أو تم إيقافه" : l.used >= l.capacity ? "اكتمل العدد، التسجيل مغلق" : null;

export async function joinLookups(companyId: string) {
  const rows = await db.select({ kind: lookups.kind, name: lookups.name }).from(lookups)
    .where(and(eq(lookups.companyId, companyId)));
  const pick = (k: string) => rows.filter((r) => r.kind === k).map((r) => r.name).sort();
  return { nationalities: pick("nationality"), cities: pick("city") };
}

/** Public self-registration. The seat is claimed atomically, so concurrent submits can never exceed capacity. */
export async function registerViaLink(token: string, i: JoinInput) {
  const link = await linkByToken(token);
  const closed = linkClosedReason(link);
  if (closed || !link) return err(closed ?? "الرابط غير صالح");
  const fullName = i.fullName?.trim();
  const phone = normalizeDigits(i.phone ?? "");
  const nationalId = normalizeDigits(i.nationalId ?? "");
  if (!fullName) return err("الاسم مطلوب");
  if (!phone) return err("رقم الجوال مطلوب");
  if (!nationalId) return err("رقم الهوية مطلوب");
  if (!saudiIdValid(nationalId)) return err("رقم الهوية غير صحيح، تأكد من الأرقام العشرة");
  const expiry = isoDate(i.idExpiry), born = isoDate(i.birthDate), today = todayInRiyadh();
  if (expiry && expiry < today) return err("الهوية منتهية الصلاحية");
  if (born && born >= today) return err("تاريخ الميلاد غير صحيح");
  const photoUrl = ownFileUrl(link.companyId, i.photoUrl, "join/");
  const idPhotoUrl = ownFileUrl(link.companyId, i.idPhotoUrl, "join/");
  if (!photoUrl) return err("الصورة الشخصية مطلوبة");
  if (!idPhotoUrl) return err("صورة الهوية مطلوبة");

  const [dupA] = await db.select({ id: applicants.id }).from(applicants).where(and(eq(applicants.companyId, link.companyId), eq(applicants.nationalId, nationalId)));
  const [dupP] = await db.select({ id: people.id }).from(people).where(and(eq(people.companyId, link.companyId), eq(people.nationalId, nationalId)));
  if (dupA || dupP) return err("رقم الهوية مسجّل مسبقاً");

  const [claimed] = await db.update(registrationLinks).set({ used: sql`${registrationLinks.used} + 1` })
    .where(and(eq(registrationLinks.id, link.id), eq(registrationLinks.active, true), lt(registrationLinks.used, registrationLinks.capacity)))
    .returning({ id: registrationLinks.id });
  if (!claimed) return err("اكتمل العدد، التسجيل مغلق");

  let cardId = "";
  try {
    const [row] = await db.insert(applicants).values({
      companyId: link.companyId, fullName, kind: link.kind === "guide" || i.kind === "guide" ? "guide" : "employee",
      phone, nationalId, nationality: blank(i.nationality), profession: blank(i.profession), birthDate: isoDate(i.birthDate), idExpiry: isoDate(i.idExpiry), notes: "سجّل عبر رابط التسجيل", partnerCompanyId: link.partnerCompanyId, projectId: link.projectId, photoUrl, idPhotoUrl,
    }).returning({ id: applicants.id });
    cardId = row.id;
  } catch {
    await db.update(registrationLinks).set({ used: sql`${registrationLinks.used} - 1` }).where(eq(registrationLinks.id, link.id));
    return err("تعذّر التسجيل، حاول مرة أخرى");
  }
  return { ok: true as const, cardId };
}
