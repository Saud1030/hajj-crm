import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { scoped } from "./scope";
import { lookups } from "@/db/schema";
import type { DB } from "@/db";

let d: DB; let a: string; let b: string;
beforeAll(async () => {
  d = await makeTestDb();
  a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  await d.insert(lookups).values([
    { companyId: a, kind: "city", name: "مكة" },
    { companyId: b, kind: "city", name: "جدة" },
  ]);
});

describe("scoped", () => {
  it("returns only rows of the given company", async () => {
    const rows = await d.select().from(lookups).where(scoped(a).eq(lookups.companyId));
    expect(rows.map((r) => r.name)).toEqual(["مكة"]);
  });
});
