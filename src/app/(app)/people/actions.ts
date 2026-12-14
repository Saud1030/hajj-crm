"use server";
import { and, eq, ilike, or, desc, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import ExcelJS from "exceljs";
import { db } from "@/db";
import { people, applicants, expenses, residencies, contracts, entitlements, emergencies, projectAssignments, attendance, violations, uniforms, communications, locations, handovers, teamMembers, evaluations } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { normalizeDigits } from "@/lib/normalize";
import { ownFileUrl } from "@/lib/files";
import type { FormState } from "@/components/ActionForm";

export type PersonInput = {
  kind: "employee" | "guide"; fullName: string; nationalId: string; phone?: string;
  nationality?: string; city?: string; title?: string; status?: "active" | "inactive"; photoUrl?: string; idPhotoUrl?: string; notes?: string;
};
export type Filters = { q?: string; kind?: string; status?: string; city?: string };

const clean = (v?: string) => (v && v.trim() ? v.trim() : null);

export async function createPerson(input: PersonInput) {
  const s = await requireAccess("hr", "w");
  const nationalId = normalizeDigits(input.nationalId ?? "");
  if (!input.fullName?.trim() || !nationalId) return { ok: false as const, error: "الاسم ورقم الهوية مطلوبان" };
  if (input.kind !== "employee" && input.kind !== "guide") return { ok: false as const, error: "النوع غير صحيح" };
  const [dup] = await db.select({ id: people.id }).from(people).where(and(eq(people.companyId, s.companyId), eq(people.nationalId, nationalId)));
  if (dup) return { ok: false as const, error: "رقم الهوية مسجل مسبقاً" };
  const [row] = await db.insert(people).values({
    companyId: s.companyId, kind: input.kind, fullName: input.fullName.trim(), nationalId,
    phone: input.phone ? normalizeDigits(input.phone) : null, nationality: clean(input.nationality), city: clean(input.city),
    title: clean(input.title), status: input.status ?? "active", photoUrl: ownFileUrl(s.companyId, input.photoUrl), idPhotoUrl: ownFileUrl(s.companyId, input.idPhotoUrl), notes: clean(input.notes),
  }).returning({ id: people.id });
  return { ok: true as const, id: row.id };
}

export async function updatePerson(id: string, input: PersonInput) {
  const s = await requireAccess("hr", "w");
  const nationalId = normalizeDigits(input.nationalId ?? "");
  if (!input.fullName?.trim() || !nationalId) return { ok: false as const, error: "الاسم ورقم الهوية مطلوبان" };
  const [dup] = await db.select({ id: people.id }).from(people).where(and(eq(people.companyId, s.companyId), eq(people.nationalId, nationalId)));
  if (dup && dup.id !== id) return { ok: false as const, error: "رقم الهوية مسجل مسبقاً" };
  await db.update(people).set({
    kind: input.kind, fullName: input.fullName.trim(), nationalId, phone: input.phone ? normalizeDigits(input.phone) : null,
    nationality: clean(input.nationality), city: clean(input.city), title: clean(input.title), status: input.status ?? "active",
    photoUrl: ownFileUrl(s.companyId, input.photoUrl), idPhotoUrl: ownFileUrl(s.companyId, input.idPhotoUrl), notes: clean(input.notes),
  }).where(and(eq(people.id, id), eq(people.companyId, s.companyId)));
  return { ok: true as const };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Deletes people of the admin's company together with everything that hangs off them, so no orphan rows are left. */
async function removePeople(companyId: string, ids: string[]) {
  const mine = (await db.select({ id: people.id }).from(people).where(and(eq(people.companyId, companyId), inArray(people.id, ids)))).map((r) => r.id);
  if (!mine.length) return 0;
  const owned = [residencies, contracts, entitlements, emergencies, projectAssignments, attendance, violations, uniforms, communications, locations, handovers, teamMembers, evaluations] as const;
  for (const t of owned) await db.delete(t).where(and(eq(t.companyId, companyId), inArray(t.personId, mine)));
  await db.update(applicants).set({ personId: null }).where(and(eq(applicants.companyId, companyId), inArray(applicants.personId, mine)));
  await db.update(expenses).set({ personId: null }).where(and(eq(expenses.companyId, companyId), inArray(expenses.personId, mine)));
  await db.delete(people).where(and(eq(people.companyId, companyId), inArray(people.id, mine)));
  return mine.length;
}
export async function deletePerson(id: string) {
  const s = await requireRole("admin");
  if (UUID_RE.test(id)) await removePeople(s.companyId, [id]);
  revalidatePath("/people");
}
export async function deletePeople(ids: string[]) {
  const s = await requireRole("admin");
  const n = await removePeople(s.companyId, (ids ?? []).filter((i) => UUID_RE.test(i)));
  revalidatePath("/people");
  return n;
}
export async function deleteSelectedPeopleForm(fd: FormData) { await deletePeople(fd.getAll("ids").map(String)); }

export async function getPerson(id: string) {
  const s = await requireAccess("hr", "r");
  const [p] = await db.select().from(people).where(and(eq(people.id, id), eq(people.companyId, s.companyId)));
  return p ?? null;
}

export async function searchPeople(f: Filters = {}) {
  const s = await requireAccess("hr", "r");
  const conds = [eq(people.companyId, s.companyId)];
  if (f.q?.trim()) {
    const q = `%${f.q.trim()}%`;
    const qd = `%${normalizeDigits(f.q)}%`;
    conds.push(or(ilike(people.fullName, q), ilike(people.nationalId, qd), ilike(people.phone, qd))!);
  }
  if (f.kind) conds.push(eq(people.kind, f.kind as "employee" | "guide"));
  if (f.status) conds.push(eq(people.status, f.status as "active" | "inactive"));
  if (f.city) conds.push(eq(people.city, f.city));
  return db.select().from(people).where(and(...conds)).orderBy(desc(people.createdAt));
}

export async function exportPeopleXlsx(f: Filters = {}): Promise<Buffer> {
  const rows = await searchPeople(f);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("الموظفون والمرشدون", { views: [{ rightToLeft: true }] });
  ws.columns = [
    { header: "الاسم", key: "fullName", width: 28 }, { header: "النوع", key: "kind", width: 10 }, { header: "رقم الهوية", key: "nationalId", width: 16 },
    { header: "الجوال", key: "phone", width: 16 }, { header: "الجنسية", key: "nationality", width: 14 }, { header: "المدينة", key: "city", width: 14 },
    { header: "المسمى", key: "title", width: 16 }, { header: "الحالة", key: "status", width: 10 },
  ];
  for (const r of rows) ws.addRow({ ...r, kind: r.kind === "guide" ? "مرشد" : "موظف", status: r.status === "active" ? "نشط" : "غير نشط" });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function fromForm(fd: FormData): PersonInput {
  const g = (k: string) => String(fd.get(k) ?? "");
  return { kind: g("kind") === "guide" ? "guide" : "employee", fullName: g("fullName"), nationalId: g("nationalId"), phone: g("phone"), nationality: g("nationality"), city: g("city"), title: g("title"), status: g("status") === "inactive" ? "inactive" : "active", photoUrl: g("photoUrl"), idPhotoUrl: g("idPhotoUrl"), notes: g("notes") };
}
export async function createPersonAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createPerson(fromForm(fd));
  if (r.ok) revalidatePath("/people");
  return r.ok ? { ok: true } : r;
}
export async function updatePersonAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await updatePerson(id, fromForm(fd));
  if (r.ok) revalidatePath("/people");
  return r;
}
