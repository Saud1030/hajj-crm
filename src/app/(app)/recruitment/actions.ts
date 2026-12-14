"use server";
import { autoNotify } from "@/lib/wa-notify";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { applicants, vacancies, partnerCompanies, people, projectAssignments, projects } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { normalizeDigits } from "@/lib/normalize";
import { ownFileUrl } from "@/lib/files";
import { todayInRiyadh } from "@/lib/expiry";
import { createPerson } from "../people/actions";
import type { FormState } from "@/components/ActionForm";

const UUID = /^[0-9a-f-]{36}$/i;
const err = (error: string) => ({ ok: false as const, error });
const blank = (v?: string) => (v && v.trim() ? v.trim() : null);
type Kind = "employee" | "guide";
type Status = "new" | "selected" | "interviewed" | "accepted" | "nominated" | "rejected" | "hired" | "terminated" | "resigned" | "ended";

async function vacancyOk(companyId: string, vacancyId: string) {
  if (!UUID.test(vacancyId)) return null;
  const [v] = await db.select().from(vacancies).where(and(eq(vacancies.id, vacancyId), eq(vacancies.companyId, companyId)));
  return v ?? null;
}
async function getApplicant(companyId: string, id: string) {
  if (!UUID.test(id)) return null;
  const [a] = await db.select().from(applicants).where(and(eq(applicants.id, id), eq(applicants.companyId, companyId)));
  return a ?? null;
}

export type ApplicantInput = { fullName: string; phone?: string; kind?: Kind; title?: string; nationalId?: string; nationality?: string; city?: string; profession?: string; birthDate?: string; idExpiry?: string; notes?: string; vacancyId?: string; photoUrl?: string; idPhotoUrl?: string };

export async function addApplicant(i: ApplicantInput) {
  const s = await requireAccess("recruitment", "w");
  if (!i.fullName?.trim()) return err("الاسم مطلوب");
  if (i.vacancyId) {
    const v = await vacancyOk(s.companyId, i.vacancyId);
    if (!v) return err("الوظيفة غير موجودة");
    if (v.status !== "open") return err("الوظيفة مغلقة");
  }
  await db.insert(applicants).values({
    companyId: s.companyId, fullName: i.fullName.trim(), kind: i.kind === "guide" ? "guide" : "employee",
    phone: i.phone ? normalizeDigits(i.phone) : null, nationalId: i.nationalId ? normalizeDigits(i.nationalId) || null : null,
    nationality: blank(i.nationality), city: blank(i.city), profession: blank(i.profession), title: blank(i.title), birthDate: blank(i.birthDate), idExpiry: blank(i.idExpiry), notes: blank(i.notes), vacancyId: i.vacancyId || null,
    photoUrl: ownFileUrl(s.companyId, i.photoUrl), idPhotoUrl: ownFileUrl(s.companyId, i.idPhotoUrl),
  });
  return { ok: true as const };
}
export async function updateApplicant(id: string, i: Omit<ApplicantInput, "vacancyId">) {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, id);
  if (!a) return err("المتقدم غير موجود");
  if (!i.fullName?.trim()) return err("الاسم مطلوب");
  await db.update(applicants).set({
    fullName: i.fullName.trim(), ...(i.kind ? { kind: i.kind === "guide" ? "guide" as const : "employee" as const } : {}), phone: i.phone ? normalizeDigits(i.phone) || null : null,
    nationalId: i.nationalId ? normalizeDigits(i.nationalId) || null : null, nationality: blank(i.nationality), profession: blank(i.profession), title: blank(i.title), birthDate: blank(i.birthDate), idExpiry: blank(i.idExpiry), notes: blank(i.notes),
    photoUrl: ownFileUrl(s.companyId, i.photoUrl), idPhotoUrl: ownFileUrl(s.companyId, i.idPhotoUrl),
  }).where(eq(applicants.id, id));
  return { ok: true as const };
}
export async function getApplicantById(id: string) {
  const s = await requireAccess("recruitment", "r");
  return getApplicant(s.companyId, id);
}
export async function listApplicants() {
  const s = await requireAccess("recruitment", "r");
  return db.select({
    id: applicants.id, fullName: applicants.fullName, phone: applicants.phone, kind: applicants.kind, status: applicants.status, personId: applicants.personId,
    nationalId: applicants.nationalId, nationality: applicants.nationality, city: applicants.city, profession: applicants.profession, birthDate: applicants.birthDate, idExpiry: applicants.idExpiry, photoUrl: applicants.photoUrl, idPhotoUrl: applicants.idPhotoUrl, vacancyId: applicants.vacancyId,
    employmentType: applicants.employmentType, fieldDate: applicants.fieldDate, fieldTime: applicants.fieldTime, fieldPlace: applicants.fieldPlace, partnerCompanyId: applicants.partnerCompanyId, projectId: applicants.projectId, projectName: projects.name, endDate: applicants.endDate, createdAt: applicants.createdAt,
    vacancyTitle: vacancies.title, partnerName: partnerCompanies.name,
  }).from(applicants)
    .leftJoin(vacancies, eq(vacancies.id, applicants.vacancyId))
    .leftJoin(partnerCompanies, eq(partnerCompanies.id, applicants.partnerCompanyId))
    .leftJoin(projects, eq(projects.id, applicants.projectId))
    .where(eq(applicants.companyId, s.companyId)).orderBy(desc(applicants.createdAt));
}

/** Moves an applicant from `from` to `to` atomically (conditional update). */
async function move(companyId: string, id: string, from: Status[], to: Status, extra: Partial<typeof applicants.$inferInsert> = {}) {
  if (!UUID.test(id)) return false;
  const got = await db.update(applicants).set({ status: to, ...extra })
    .where(and(eq(applicants.id, id), eq(applicants.companyId, companyId), inArr(from))).returning({ id: applicants.id });
  return got.length > 0;
}
import { inArray } from "drizzle-orm";
const inArr = (from: Status[]) => inArray(applicants.status, from);

export async function selectForInterview(id: string) {
  const s = await requireAccess("recruitment", "w");
  const ok = await move(s.companyId, id, ["new"], "selected");
  if (!ok) return err("لا يمكن اختيار هذا المتقدم للمقابلة");
  await autoNotify(s.companyId, id, "selected");
  revalidatePath("/recruitment");
  return { ok: true as const };
}
export async function setApplicantStatus(id: string, status: "accepted" | "rejected") {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, id);
  const from: Status[] = status === "rejected" && a?.kind === "guide" ? ["new", "selected", "interviewed", "accepted", "nominated"] : ["new", "selected", "interviewed"];
  const ok = await move(s.companyId, id, from, status);
  if (ok) await autoNotify(s.companyId, id, status);
  revalidatePath("/recruitment");
  return ok ? { ok: true as const } : err("لا يمكن تغيير حالة هذا المتقدم");
}
/** Sets or moves the field tour of an accepted guide. */
export async function setFieldTour(id: string, i: { date: string; time?: string; place?: string }, today = todayInRiyadh()) {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, id);
  if (!a || a.kind !== "guide" || a.status !== "accepted") return err("الجولة للمرشح المقبول كمرشد فقط");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date ?? "")) return err("حدد تاريخ الجولة");
  if (i.date < today) return err("التاريخ قديم");
  await db.update(applicants).set({ fieldDate: i.date, fieldTime: blank(i.time), fieldPlace: blank(i.place) }).where(and(eq(applicants.id, id), eq(applicants.companyId, s.companyId)));
  revalidatePath("/recruitment");
  return { ok: true as const };
}
/** The guide is back from the field tour: nominate them. */
export async function nominate(id: string) {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, id);
  if (!a || a.kind !== "guide" || !a.fieldDate) return err("حدد موعد الجولة أولاً");
  const ok = await move(s.companyId, id, ["accepted"], "nominated");
  revalidatePath("/recruitment");
  return ok ? { ok: true as const } : err("لا يمكن ترشيح هذا المتقدم");
}
/** Turns an accepted applicant into a person on the chosen employment basis. */
export async function convertApplicant(id: string, nationalId?: string, employmentType: "permanent" | "temporary" | "contract" = "permanent") {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, id);
  if (!a) return err("المتقدم غير موجود");
  if (a.status !== "accepted" && a.status !== "nominated") return err("يجب قبول المتقدم أولاً");
  if (a.personId) return err("تم تحويله مسبقاً");
  if (!["permanent", "temporary", "contract"].includes(employmentType)) return err("نوع التوظيف غير صحيح");
  const nid = normalizeDigits(nationalId ?? "") || a.nationalId || "";
  const r = await createPerson({ kind: a.kind, fullName: a.fullName, nationalId: nid, phone: a.phone ?? undefined, nationality: a.nationality ?? undefined, city: a.city ?? undefined, title: a.title ?? a.profession ?? undefined, notes: a.notes ?? undefined, photoUrl: a.photoUrl ?? undefined, idPhotoUrl: a.idPhotoUrl ?? undefined });
  if (!r.ok) return r;
  await db.update(applicants).set({ personId: r.id, status: "hired", employmentType, nationalId: nid }).where(eq(applicants.id, id));
  if (a.projectId) await db.insert(projectAssignments).values({ companyId: s.companyId, projectId: a.projectId, personId: r.id }).onConflictDoNothing();
  return { ok: true as const, personId: r.id };
}
/** Ends employment: terminated, resigned or contract/work ended. The person file becomes inactive. */
export async function separate(id: string, kind: "terminated" | "resigned" | "ended", date = todayInRiyadh()) {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, id);
  if (!a || a.status !== "hired") return err("الشخص ليس على رأس العمل");
  if (!["terminated", "resigned", "ended"].includes(kind)) return err("نوع الإنهاء غير صحيح");
  const ok = await move(s.companyId, id, ["hired"], kind, { endDate: date });
  if (!ok) return err("الشخص ليس على رأس العمل");
  if (a.personId) await db.update(people).set({ status: "inactive" }).where(and(eq(people.id, a.personId), eq(people.companyId, s.companyId)));
  revalidatePath("/recruitment"); revalidatePath("/people");
  return { ok: true as const };
}
export async function applyToVacancy(applicantId: string, vacancyId: string) {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, applicantId);
  if (!a) return err("المتقدم غير موجود");
  const v = await vacancyOk(s.companyId, vacancyId);
  if (!v) return err("الوظيفة غير موجودة");
  if (v.status !== "open") return err("الوظيفة مغلقة");
  if (v.kind !== a.kind) return err("نوع الوظيفة لا يطابق نوع المتقدم");
  if (a.status !== "new") return err("لا يمكن تقديم طلب بعد بدء إجراءات التوظيف");
  await db.update(applicants).set({ vacancyId }).where(eq(applicants.id, applicantId));
  return { ok: true as const };
}
export async function assignPartner(applicantId: string, partnerCompanyId: string) {
  const s = await requireAccess("recruitment", "w");
  const a = await getApplicant(s.companyId, applicantId);
  if (!a || a.status !== "hired") return err("اختر موظفاً على رأس العمل");
  if (!UUID.test(partnerCompanyId)) return err("الشركة غير موجودة");
  const [c] = await db.select({ id: partnerCompanies.id }).from(partnerCompanies).where(and(eq(partnerCompanies.id, partnerCompanyId), eq(partnerCompanies.companyId, s.companyId)));
  if (!c) return err("الشركة غير موجودة");
  await db.update(applicants).set({ partnerCompanyId }).where(eq(applicants.id, applicantId));
  return { ok: true as const };
}

// ---- form wrappers ----
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const inputOf = (fd: FormData): ApplicantInput => ({ fullName: str(fd, "fullName"), phone: str(fd, "phone"), kind: fd.has("kind") ? (fd.get("kind") === "guide" ? "guide" : "employee") : undefined, title: str(fd, "title"), nationalId: str(fd, "nationalId"), nationality: str(fd, "nationality"), city: str(fd, "city"), profession: str(fd, "profession"), birthDate: str(fd, "birthDate"), idExpiry: str(fd, "idExpiry"), notes: str(fd, "notes"), vacancyId: str(fd, "vacancyId") || undefined, photoUrl: str(fd, "photoUrl"), idPhotoUrl: str(fd, "idPhotoUrl") });
export async function addApplicantAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addApplicant(inputOf(fd));
  if (r.ok) revalidatePath("/recruitment");
  return r;
}
export async function updateApplicantAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await updateApplicant(id, inputOf(fd));
  if (r.ok) revalidatePath("/recruitment");
  return r;
}
export async function convertApplicantAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await convertApplicant(id, str(fd, "nationalId"), str(fd, "employmentType") as "permanent");
  if (r.ok) { revalidatePath("/recruitment"); revalidatePath("/people"); }
  return r.ok ? { ok: true } : r;
}
export async function applyAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await applyToVacancy(str(fd, "applicantId"), str(fd, "vacancyId"));
  if (r.ok) revalidatePath("/recruitment");
  return r;
}
export async function assignPartnerAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await assignPartner(str(fd, "applicantId"), str(fd, "partnerCompanyId"));
  if (r.ok) revalidatePath("/recruitment");
  return r;
}
export async function fieldTourAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  return setFieldTour(id, { date: str(fd, "date"), time: str(fd, "time"), place: str(fd, "place") });
}
export async function nominateForm(id: string) { await nominate(id); }
export async function selectForm(id: string) { await selectForInterview(id); }
export async function decideForm(id: string, status: "accepted" | "rejected") { await setApplicantStatus(id, status); }
export async function separateForm(id: string, kind: "terminated" | "resigned" | "ended") { await separate(id, kind); }
