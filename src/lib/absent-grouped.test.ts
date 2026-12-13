import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { people, projects, projectAssignments, partnerCompanies, attendance } from "@/db/schema";
import { listAbsentGrouped } from "@/app/(app)/attendance/actions";

let a: string, b: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-0000000000e2", companyId, role: "admin" as never, name: "م" });
const person = async (c: string, name: string, nid: string) => (await db.insert(people).values({ companyId: c, kind: "employee", fullName: name, nationalId: nid }).returning({ id: people.id }))[0].id;
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  const [c1] = await db.insert(partnerCompanies).values({ companyId: a, name: "شركة الأمل" }).returning();
  const [c2] = await db.insert(partnerCompanies).values({ companyId: a, name: "شركة النور" }).returning();
  const [p1] = await db.insert(projects).values({ companyId: a, name: "مشروع منى", partnerCompanyId: c1.id }).returning();
  const [p2] = await db.insert(projects).values({ companyId: a, name: "مشروع عرفات", partnerCompanyId: c2.id }).returning();
  const [p3] = await db.insert(projects).values({ companyId: a, name: "منتهي", partnerCompanyId: c2.id, status: "done" }).returning();
  const x = await person(a, "أ", "1000000021"), y = await person(a, "ب", "1000000022"), z = await person(a, "ج", "1000000023"), w = await person(a, "حاضر", "1000000024");
  await person(b, "غريب", "1000000025");
  await db.insert(projectAssignments).values([{ companyId: a, projectId: p1.id, personId: x }, { companyId: a, projectId: p2.id, personId: x }, { companyId: a, projectId: p2.id, personId: y }, { companyId: a, projectId: p3.id, personId: z }, { companyId: a, projectId: p1.id, personId: w }]);
  await db.insert(attendance).values({ companyId: a, personId: w, workDate: "2026-12-13", checkIn: new Date() });
});
afterEach(() => setSessionOverride(undefined));

describe("absent grouped by company and project", () => {
  it("groups company -> project, handles multi-project, finished projects, unassigned, present and other tenants", async () => {
    setSessionOverride(s(a));
    const { groups, total } = await listAbsentGrouped("2026-12-13");
    expect(total).toBe(3);
    expect(groups.map((g) => g.company)).toEqual(["شركة الأمل", "شركة النور", "بدون مشروع"]);
    const names = (c: string) => groups.find((g) => g.company === c)!.projects.map((p) => `${p.project}:${p.people.map((q) => q.fullName).join(",")}`);
    expect(names("شركة الأمل")).toEqual(["مشروع منى:أ"]);
    expect(names("شركة النور")).toEqual(["مشروع عرفات:أ,ب"]);
    expect(names("بدون مشروع")).toEqual(["غير مسند لأي مشروع:ج"]);
  });
  it("other company sees only its own", async () => {
    setSessionOverride(s(b));
    const r = await listAbsentGrouped("2026-12-13");
    expect(r.total).toBe(1); expect(r.groups).toHaveLength(1);
  });
});
