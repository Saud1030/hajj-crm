import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createPerson } from "@/app/(app)/people/actions";
import { createProject, listProjects } from "@/app/(app)/projects/actions";
import { addPartner, listPartners, addOffice, listOffices, addDepartment, assignToDepartment, listDepartments, createTeam, addTeamMember, listTeams } from "@/app/(app)/org/actions";

let a: string; let b: string; let pa: string; let pb: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role: "admin" as const, name: "t" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  setSessionOverride(s(a)); pa = (await createPerson({ kind: "employee", fullName: "أ", nationalId: "1" }) as { id: string }).id;
  setSessionOverride(s(b)); pb = (await createPerson({ kind: "employee", fullName: "ب", nationalId: "2" }) as { id: string }).id;
});
afterEach(() => setSessionOverride(undefined));

describe("organization", () => {
  it("companies: required, unique, linked to projects, scoped", async () => {
    setSessionOverride(s(a));
    expect((await addPartner({ name: " " })).ok).toBe(false);
    expect((await addPartner({ name: "شركة الحج" })).ok).toBe(true);
    expect((await addPartner({ name: "شركة الحج" })).ok).toBe(false);
    const [c] = await listPartners();
    expect((await createProject({ name: "P", partnerCompanyId: c.id, amount: "1500.5" })).ok).toBe(true);
    expect((await createProject({ name: "Bad", amount: "-5" })).ok).toBe(false);
    expect((await listProjects()).find((x) => x.name === "P")?.amount).toBe("1500.50");
    expect((await listProjects())[0].partnerName).toBe("شركة الحج");
    expect((await createProject({ name: "Q", partnerCompanyId: "00000000-0000-0000-0000-0000000000aa" })).ok).toBe(false);
    setSessionOverride(s(b));
    expect(await listPartners()).toEqual([]);
    expect((await createProject({ name: "X", partnerCompanyId: c.id })).ok).toBe(false);
  });
  it("offices and departments reject foreign references", async () => {
    setSessionOverride(s(a));
    expect((await addOffice({ name: "مكتب مكة", managerId: pb })).ok).toBe(false);
    expect((await addOffice({ name: "مكتب مكة", city: "مكة", managerId: pa })).ok).toBe(true);
    const [o] = await listOffices();
    expect(o.manager).toBe("أ");
    expect((await addDepartment({ name: "العمليات", officeId: o.id, headId: pa })).ok).toBe(true);
    expect((await addDepartment({ name: "العمليات" })).ok).toBe(false);
    const [d] = await listDepartments();
    expect((await assignToDepartment(pa, d.id)).ok).toBe(true);
    expect((await listDepartments())[0].members.map((m) => m.name)).toEqual(["أ"]);
    setSessionOverride(s(b));
    expect((await addDepartment({ name: "X", officeId: o.id })).ok).toBe(false);
    expect((await assignToDepartment(pb, d.id)).ok).toBe(false);
    expect(await listDepartments()).toEqual([]);
  });
  it("teams: leader joins as member, no duplicates, scoped", async () => {
    setSessionOverride(s(a));
    const pj = (await createProject({ name: "T" }) as { id: string }).id;
    const t = await createTeam({ name: "فريق 1", projectId: pj, leaderId: pa });
    expect(t.ok).toBe(true);
    const id = (t as { id: string }).id;
    expect((await addTeamMember(id, pa)).ok).toBe(true);
    expect((await addTeamMember(id, pb)).ok).toBe(false);
    const [row] = await listTeams();
    expect(row.members.length).toBe(1);
    expect(row.leader).toBe("أ");
    setSessionOverride(s(b));
    expect((await addTeamMember(id, pb)).ok).toBe(false);
    expect(await listTeams()).toEqual([]);
  });
});

import { addLookup, listLookups } from "@/app/(app)/settings/lookups/actions";
describe("countries lookup", () => {
  it("adds countries, rejects blanks and duplicates, scoped", async () => {
    setSessionOverride(s(a));
    expect((await addLookup("country", " ")).ok).toBe(false);
    expect((await addLookup("country", "السعودية")).ok).toBe(true);
    expect((await addLookup("country", "السعودية")).ok).toBe(false);
    expect((await listLookups("country")).map((x) => x.name)).toEqual(["السعودية"]);
    setSessionOverride(s(b));
    expect(await listLookups("country")).toEqual([]);
  });
});
