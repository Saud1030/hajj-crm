import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createPerson, searchPeople, deletePerson, exportPeopleXlsx } from "@/app/(app)/people/actions";

let a: string; let b: string;
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });
afterEach(() => setSessionOverride(undefined));
const s = (role: "admin" | "data_entry", companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role, name: "t" });

describe("people photos", () => {
  it("keeps own-company file URLs and drops foreign or external ones", async () => {
    setSessionOverride(s("admin", a));
    const own = `/api/file?p=${encodeURIComponent(a + "/x.jpg")}`;
    const foreign = `/api/file?p=${encodeURIComponent(b + "/x.jpg")}`;
    expect((await createPerson({ kind: "employee", fullName: "صور", nationalId: "5550001", photoUrl: own, idPhotoUrl: foreign })).ok).toBe(true);
    const p = (await searchPeople({ q: "5550001" }))[0];
    expect(p.photoUrl).toBe(own);
    expect(p.idPhotoUrl).toBeNull();
  });
});

describe("people", () => {
  it("normalizes Arabic digits and rejects duplicate national id", async () => {
    setSessionOverride(s("admin", a));
    const r1 = await createPerson({ kind: "guide", fullName: "أحمد", nationalId: "١٠٢٣٤٥٦٧٨٩", phone: "٠٥٥١٢٣٤٥٦٧" });
    expect(r1.ok).toBe(true);
    const [p] = await searchPeople({ q: "1023456789" });
    expect(p.nationalId).toBe("1023456789");
    expect(p.phone).toBe("0551234567");
    const r2 = await createPerson({ kind: "employee", fullName: "آخر", nationalId: "1023456789" });
    expect(r2).toMatchObject({ ok: false });
    expect((r2 as { error: string }).error).toContain("مسجل");
  });
  it("search by Arabic-digit query works", async () => {
    setSessionOverride(s("admin", a));
    expect((await searchPeople({ q: "١٠٢٣٤٥" })).length).toBe(1);
  });
  it("company B cannot see company A people", async () => {
    setSessionOverride(s("admin", b));
    expect(await searchPeople({})).toEqual([]);
    // same national id is allowed in another company
    expect((await createPerson({ kind: "employee", fullName: "ب", nationalId: "1023456789" })).ok).toBe(true);
  });
  it("data_entry cannot delete", async () => {
    setSessionOverride(s("admin", a));
    const [p] = await searchPeople({});
    setSessionOverride(s("data_entry", a));
    await expect(deletePerson(p.id)).rejects.toThrow();
  });
  it("exports xlsx buffer", async () => {
    setSessionOverride(s("admin", a));
    expect((await exportPeopleXlsx()).length).toBeGreaterThan(1000);
  });
});
