import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import * as T from "@/db/schema";
import type { Module } from "./roles";

type Cascade = (companyId: string, ids: string[]) => Promise<void>;
type Entry = { table: any; module: Module; cascade?: Cascade };

/** Everything the "حذف" buttons may remove: table, the module whose write access is required, and what hangs off it. */
export const DELETABLE: Record<string, Entry> = {
  partnerCompany: { table: T.partnerCompanies, module: "operations", cascade: async (c, ids) => {
    await db.update(T.applicants).set({ partnerCompanyId: null }).where(and(eq(T.applicants.companyId, c), inArray(T.applicants.partnerCompanyId, ids)));
    await db.update(T.projects).set({ partnerCompanyId: null }).where(and(eq(T.projects.companyId, c), inArray(T.projects.partnerCompanyId, ids)));
    await db.delete(T.registrationLinks).where(and(eq(T.registrationLinks.companyId, c), inArray(T.registrationLinks.partnerCompanyId, ids)));
  } },
  office: { table: T.offices, module: "operations", cascade: async (c, ids) => {
    await db.update(T.departments).set({ officeId: null }).where(and(eq(T.departments.companyId, c), inArray(T.departments.officeId, ids)));
  } },
  department: { table: T.departments, module: "operations", cascade: async (c, ids) => {
    await db.update(T.people).set({ departmentId: null }).where(and(eq(T.people.companyId, c), inArray(T.people.departmentId, ids)));
  } },
  team: { table: T.teams, module: "operations", cascade: async (c, ids) => {
    await db.delete(T.teamMembers).where(and(eq(T.teamMembers.companyId, c), inArray(T.teamMembers.teamId, ids)));
  } },
  project: { table: T.projects, module: "operations", cascade: async (c, ids) => {
    await db.delete(T.projectAssignments).where(and(eq(T.projectAssignments.companyId, c), inArray(T.projectAssignments.projectId, ids)));
    await db.delete(T.registrationLinks).where(and(eq(T.registrationLinks.companyId, c), inArray(T.registrationLinks.projectId, ids)));
    await db.update(T.applicants).set({ projectId: null }).where(and(eq(T.applicants.companyId, c), inArray(T.applicants.projectId, ids)));
    await db.update(T.expenses).set({ projectId: null }).where(and(eq(T.expenses.companyId, c), inArray(T.expenses.projectId, ids)));
    await db.update(T.attendance).set({ projectId: null }).where(and(eq(T.attendance.companyId, c), inArray(T.attendance.projectId, ids)));
    await db.update(T.teams).set({ projectId: null }).where(and(eq(T.teams.companyId, c), inArray(T.teams.projectId, ids)));
  } },
  vehicle: { table: T.vehicles, module: "operations", cascade: async (c, ids) => {
    await db.delete(T.handovers).where(and(eq(T.handovers.companyId, c), inArray(T.handovers.vehicleId, ids)));
  } },
  attendance: { table: T.attendance, module: "attendance" },
  handover: { table: T.handovers, module: "operations" },
  contract: { table: T.contracts, module: "hr" },
  entitlement: { table: T.entitlements, module: "hr" },
  emergency: { table: T.emergencies, module: "hr" },
  expense: { table: T.expenses, module: "finance" },
  uniform: { table: T.uniforms, module: "uniforms" },
  message: { table: T.messages, module: "messages" },
  communication: { table: T.communications, module: "messages" },
  residency: { table: T.residencies, module: "residencies" },
  vacancy: { table: T.vacancies, module: "recruitment", cascade: async (c, ids) => {
    await db.update(T.applicants).set({ vacancyId: null }).where(and(eq(T.applicants.companyId, c), inArray(T.applicants.vacancyId, ids)));
  } },
  slot: { table: T.interviewSlots, module: "recruitment", cascade: async (c, ids) => {
    await db.delete(T.interviewAppointments).where(and(eq(T.interviewAppointments.companyId, c), inArray(T.interviewAppointments.slotId, ids)));
  } },
  appointment: { table: T.interviewAppointments, module: "recruitment" },
  applicant: { table: T.applicants, module: "recruitment", cascade: async (c, ids) => {
    await db.delete(T.interviewAppointments).where(and(eq(T.interviewAppointments.companyId, c), inArray(T.interviewAppointments.applicantId, ids)));
    await db.delete(T.interviews).where(and(eq(T.interviews.companyId, c), inArray(T.interviews.applicantId, ids)));
    await db.delete(T.whatsappLog).where(and(eq(T.whatsappLog.companyId, c), inArray(T.whatsappLog.applicantId, ids)));
  } },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isDeletableKind = (k: string) => Object.prototype.hasOwnProperty.call(DELETABLE, k);

/** Deletes rows of one kind inside the company, cascading to dependents. Returns how many rows were removed. */
export async function deleteOwned(kind: string, companyId: string, ids: string[]) {
  if (!isDeletableKind(kind)) return 0;
  const e = DELETABLE[kind];
  const mine = (await db.select({ id: e.table.id }).from(e.table).where(and(eq(e.table.companyId, companyId), inArray(e.table.id, ids.filter((i) => UUID.test(i)))))).map((r: { id: string }) => r.id);
  if (!mine.length) return 0;
  if (e.cascade) await e.cascade(companyId, mine);
  await db.delete(e.table).where(and(eq(e.table.companyId, companyId), inArray(e.table.id, mine)));
  return mine.length;
}
