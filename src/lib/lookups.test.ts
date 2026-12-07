import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { addLookup, listLookups } from "@/app/(app)/settings/lookups/actions";

let a: string; let b: string;
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });
afterEach(() => setSessionOverride(undefined));
const s = (role: "admin" | "data_entry", companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role, name: "t" });

describe("lookups", () => {
  it("data_entry cannot add", async () => {
    setSessionOverride(s("data_entry", a));
    await expect(addLookup("city", "مكة")).rejects.toThrow();
  });
  it("admin adds, and lists only own company", async () => {
    setSessionOverride(s("admin", a)); await addLookup("city", "مكة");
    setSessionOverride(s("admin", b)); await addLookup("city", "جدة");
    expect((await listLookups("city")).map((x) => x.name)).toEqual(["جدة"]);
  });
});
