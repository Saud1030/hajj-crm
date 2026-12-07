import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createPerson } from "@/app/(app)/people/actions";
import { addFineType, listFineTypes, deleteFineType } from "@/app/(app)/violations/types/actions";
import { addViolation, listViolations } from "@/app/(app)/violations/actions";

let a: string; let b: string; let pa: string;
const s = (companyId: string, role: "admin" | "data_entry" = "admin") => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role, name: "t" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  setSessionOverride(s(a)); pa = (await createPerson({ kind: "guide", fullName: "أ", nationalId: "1" }) as { id: string }).id;
});
afterEach(() => setSessionOverride(undefined));

describe("fine types", () => {
  it("only admin manages types; negative default rejected", async () => {
    setSessionOverride(s(a, "data_entry"));
    await expect(addFineType({ name: "تأخر", defaultAmount: "50" })).rejects.toThrow();
    setSessionOverride(s(a));
    expect((await addFineType({ name: "تأخر", defaultAmount: "-1" })).ok).toBe(false);
    expect((await addFineType({ name: "تأخر", defaultAmount: "50" })).ok).toBe(true);
  });
  it("violation with a type uses its default amount unless overridden", async () => {
    setSessionOverride(s(a));
    const [t] = await listFineTypes();
    expect((await addViolation({ personId: pa, date: "2026-12-01", description: "x", fineTypeId: t.id })).ok).toBe(true);
    expect((await addViolation({ personId: pa, date: "2026-12-02", description: "y", fineTypeId: t.id, penaltyAmount: "80" })).ok).toBe(true);
    const rows = await listViolations();
    expect(rows.map((r) => r.penaltyAmount).sort()).toEqual(["50.00", "80.00"]);
    expect(rows.find((r) => r.description === "x")?.fineTypeName).toBe("تأخر");
  });
  it("other company's fine type is rejected; list is scoped", async () => {
    setSessionOverride(s(b));
    expect(await listFineTypes()).toEqual([]);
    const [t] = await (async () => { setSessionOverride(s(a)); return listFineTypes(); })();
    setSessionOverride(s(b));
    const pb = (await createPerson({ kind: "guide", fullName: "ب", nationalId: "2" }) as { id: string }).id;
    expect((await addViolation({ personId: pb, date: "2026-12-01", description: "z", fineTypeId: t.id })).ok).toBe(false);
  });
  it("delete removes the type", async () => {
    setSessionOverride(s(a));
    const [t] = await listFineTypes(); await deleteFineType(t.id);
    expect(await listFineTypes()).toEqual([]);
  });
});
