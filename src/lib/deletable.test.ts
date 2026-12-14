import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { partnerCompanies, projects, applicants, projectAssignments, registrationLinks, interviewSlots, interviewAppointments, vacancies, expenses } from "@/db/schema";
import { deleteOwned, DELETABLE } from "./deletable";

let a: string, b: string;
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });

describe("generic delete", () => {
  it("only knows whitelisted kinds and ignores bad ids", async () => {
    expect(await deleteOwned("users", a, ["x"])).toBe(0);
    expect(await deleteOwned("__proto__", a, ["x"])).toBe(0);
    expect(await deleteOwned("project", a, ["nope"])).toBe(0);
  });
  it("deletes a partner company, unlinking applicants and projects and dropping its links", async () => {
    const [pc] = await db.insert(partnerCompanies).values({ companyId: a, name: "ش" }).returning({ id: partnerCompanies.id });
    const [pj] = await db.insert(projects).values({ companyId: a, name: "م", partnerCompanyId: pc.id } as any).returning({ id: projects.id });
    const [ap] = await db.insert(applicants).values({ companyId: a, fullName: "س", kind: "employee", partnerCompanyId: pc.id, projectId: pj.id }).returning({ id: applicants.id });
    await db.insert(registrationLinks).values({ companyId: a, token: "t1", capacity: 5, partnerCompanyId: pc.id, projectId: pj.id } as any);
    expect(await deleteOwned("partnerCompany", b, [pc.id])).toBe(0); // other company cannot
    expect(await deleteOwned("partnerCompany", a, [pc.id])).toBe(1);
    const [after] = await db.select().from(applicants).where(eq(applicants.id, ap.id));
    expect(after.partnerCompanyId).toBeNull();
    expect((await db.select().from(projects).where(eq(projects.id, pj.id)))[0].partnerCompanyId).toBeNull();
    expect(await db.select().from(registrationLinks).where(eq(registrationLinks.token, "t1"))).toHaveLength(0);
  });
  it("deleting a project removes assignments/links and unlinks applicants and expenses", async () => {
    const [pj] = await db.insert(projects).values({ companyId: a, name: "م2" } as any).returning({ id: projects.id });
    const [ap] = await db.insert(applicants).values({ companyId: a, fullName: "ع", kind: "employee", projectId: pj.id }).returning({ id: applicants.id });
    await db.insert(projectAssignments).values({ companyId: a, projectId: pj.id, personId: "00000000-0000-0000-0000-0000000000aa" } as any);
    await db.insert(expenses).values({ companyId: a, projectId: pj.id, amount: "5", date: "2026-12-01" } as any);
    expect(await deleteOwned("project", a, [pj.id])).toBe(1);
    expect((await db.select().from(applicants).where(eq(applicants.id, ap.id)))[0].projectId).toBeNull();
    expect(await db.select().from(projectAssignments).where(eq(projectAssignments.projectId, pj.id))).toHaveLength(0);
    expect((await db.select().from(expenses).where(eq(expenses.projectId, pj.id)))).toHaveLength(0);
  });
  it("deleting a slot removes its appointments; deleting an applicant removes theirs; vacancy unlinks", async () => {
    const [sl] = await db.insert(interviewSlots).values({ companyId: a, date: "2026-12-30", startTime: "10:00", endTime: "10:30" }).returning({ id: interviewSlots.id });
    const [vc] = await db.insert(vacancies).values({ companyId: a, title: "و", kind: "employee", positions: "1" } as any).returning({ id: vacancies.id });
    const [ap] = await db.insert(applicants).values({ companyId: a, fullName: "ف", kind: "employee", vacancyId: vc.id }).returning({ id: applicants.id });
    await db.insert(interviewAppointments).values({ companyId: a, applicantId: ap.id, slotId: sl.id });
    expect(await deleteOwned("vacancy", a, [vc.id])).toBe(1);
    expect((await db.select().from(applicants).where(eq(applicants.id, ap.id)))[0].vacancyId).toBeNull();
    expect(await deleteOwned("applicant", a, [ap.id])).toBe(1);
    expect(await db.select().from(interviewAppointments).where(eq(interviewAppointments.slotId, sl.id))).toHaveLength(0);
    expect(await deleteOwned("slot", a, [sl.id])).toBe(1);
  });
  it("every registered kind has a table with companyId and id", () => {
    for (const [k, e] of Object.entries(DELETABLE)) { expect(e.table.id, k).toBeTruthy(); expect(e.table.companyId, k).toBeTruthy(); }
  });
});
