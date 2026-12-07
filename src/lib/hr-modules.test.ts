import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createPerson, searchPeople } from "@/app/(app)/people/actions";
import { addResidency, listResidencies, listExpiring, restrictResidency, liftRestriction, listRestricted, listUnrestricted } from "@/app/(app)/residencies/actions";
import { addContract } from "@/app/(app)/hr/contracts/actions";
import { addEntitlement } from "@/app/(app)/hr/entitlements/actions";
import { addEmergency, listEmergencies, closeEmergency } from "@/app/(app)/hr/emergencies/actions";
import { addApplicant, listApplicants, setApplicantStatus, convertApplicant } from "@/app/(app)/recruitment/actions";
import { createProject, assignPerson, listAssigned } from "@/app/(app)/projects/actions";

let a: string; let b: string; let pa: string; let pb: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role: "admin" as const, name: "t" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  setSessionOverride(s(a)); pa = (await createPerson({ kind: "guide", fullName: "أ", nationalId: "111" }) as { id: string }).id;
  setSessionOverride(s(b)); pb = (await createPerson({ kind: "guide", fullName: "ب", nationalId: "222" }) as { id: string }).id;
});
afterEach(() => setSessionOverride(undefined));

describe("residencies", () => {
  it("lists with status, only expiring/expired in listExpiring", async () => {
    setSessionOverride(s(a));
    await addResidency({ personId: pa, number: "٢٠٠١", expiryDate: "2026-12-07" });
    await addResidency({ personId: pa, number: "2002", expiryDate: "2027-06-01" });
    await addResidency({ personId: pa, number: "2003", expiryDate: "2026-12-06" });
    const all = await listResidencies("2026-12-07");
    expect(all.map((r) => r.status)).toEqual(["expired", "expiring", "valid"]);
    expect((await listExpiring("2026-12-07")).length).toBe(2);
    expect(all.find((r) => r.number === "2001")).toBeTruthy();
  });
  it("cannot attach a residency to another company's person", async () => {
    setSessionOverride(s(a));
    expect((await addResidency({ personId: pb, number: "1", expiryDate: "2027-01-01" })).ok).toBe(false);
  });
});

describe("contracts / entitlements / emergencies", () => {
  it("rejects end before start, negative salary", async () => {
    setSessionOverride(s(a));
    expect((await addContract({ personId: pa, startDate: "2026-06-01", endDate: "2026-05-01" })).ok).toBe(false);
    expect((await addContract({ personId: pa, startDate: "2026-05-01", endDate: "2026-06-01", salary: "-5" })).ok).toBe(false);
    expect((await addContract({ personId: pa, startDate: "2026-05-01", endDate: "2026-06-01", salary: "3000" })).ok).toBe(true);
  });
  it("entitlement needs item and non-negative amount", async () => {
    setSessionOverride(s(a));
    expect((await addEntitlement({ personId: pa, item: " " })).ok).toBe(false);
    expect((await addEntitlement({ personId: pa, item: "سكن", amount: "-1" })).ok).toBe(false);
    expect((await addEntitlement({ personId: pa, item: "سكن", amount: "500" })).ok).toBe(true);
  });
  it("emergency opens then closes", async () => {
    setSessionOverride(s(a));
    await addEmergency({ personId: pa, type: "إصابة", date: "2026-12-01" });
    const [e] = await listEmergencies(); expect(e.status).toBe("open");
    await closeEmergency(e.id); expect((await listEmergencies())[0].status).toBe("closed");
  });
});

describe("recruitment", () => {
  it("converts only accepted applicants, once", async () => {
    setSessionOverride(s(a));
    await addApplicant({ fullName: "متقدم", kind: "guide" });
    const [ap] = await listApplicants();
    expect((await convertApplicant(ap.id, "333")).ok).toBe(false);
    await setApplicantStatus(ap.id, "accepted");
    const r = await convertApplicant(ap.id, "٣٣٣");
    expect(r.ok).toBe(true);
    expect((await searchPeople({ q: "333" }))[0].kind).toBe("guide");
    expect((await convertApplicant(ap.id, "444")).ok).toBe(false);
  });
  it("rejected applicant cannot convert", async () => {
    setSessionOverride(s(a));
    await addApplicant({ fullName: "مرفوض", kind: "employee" });
    const ap = (await listApplicants()).find((x) => x.fullName === "مرفوض")!;
    await setApplicantStatus(ap.id, "rejected");
    expect((await convertApplicant(ap.id, "555")).ok).toBe(false);
  });
});

describe("projects", () => {
  it("double assignment is a no-op; other company's person rejected", async () => {
    setSessionOverride(s(a));
    const p = await createProject({ name: "حج" }) as { id: string };
    await assignPerson(p.id, pa); await assignPerson(p.id, pa);
    expect((await listAssigned(p.id)).length).toBe(1);
    expect((await assignPerson(p.id, pb)).ok).toBe(false);
  });
});

describe("restricted residencies", () => {
  it("needs a reason, lists restricted, lifts, and is company-scoped", async () => {
    setSessionOverride(s(a));
    const [r] = await listUnrestricted();
    expect((await restrictResidency(r.id, " ")).ok).toBe(false);
    expect((await restrictResidency(r.id, "مخالفة نظام العمل", "2026-12-07")).ok).toBe(true);
    expect((await listRestricted()).map((x) => x.reason)).toEqual(["مخالفة نظام العمل"]);
    expect((await listUnrestricted()).some((x) => x.id === r.id)).toBe(false);
    setSessionOverride(s(b));
    expect(await listRestricted()).toEqual([]);
    expect((await restrictResidency(r.id, "x")).ok).toBe(false);
    setSessionOverride(s(a));
    await liftRestriction(r.id);
    expect(await listRestricted()).toEqual([]);
  });
});
