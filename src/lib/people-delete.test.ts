import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { applicants, residencies, people } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createPerson } from "@/app/(app)/people/actions";
import { deletePeople } from "@/app/(app)/people/actions";

let a: string, b: string;
const as = (companyId: string, role: string) => setSessionOverride({ userId: "00000000-0000-0000-0000-000000000001", companyId, role, name: "t" } as any);
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });

describe("deleting employees", () => {
  it("removes people with their dependents, keeps applicants, ignores other companies, admin only", async () => {
    as(a, "admin");
    const p1 = await createPerson({ kind: "employee", fullName: "أ", nationalId: "2000000011" } as any);
    const p2 = await createPerson({ kind: "guide", fullName: "ب", nationalId: "2000000022" } as any);
    if (!p1.ok || !p2.ok) throw new Error();
    await db.insert(residencies).values({ companyId: a, personId: p1.id, number: "1", expiryDate: "2027-01-01" } as any);
    const [ap] = await db.insert(applicants).values({ companyId: a, fullName: "أ", kind: "employee", personId: p1.id, status: "hired" }).returning({ id: applicants.id });
    as(b, "admin");
    const other = await createPerson({ kind: "employee", fullName: "ج", nationalId: "2000000033" } as any);
    if (!other.ok) throw new Error();
    as(a, "hr");
    await expect(deletePeople([p1.id])).rejects.toBeTruthy();
    as(a, "admin");
    expect(await deletePeople([p1.id, p2.id, other.id, "not-a-uuid"])).toBe(2);
    expect(await db.select().from(people).where(eq(people.id, p1.id))).toHaveLength(0);
    expect(await db.select().from(residencies).where(eq(residencies.personId, p1.id))).toHaveLength(0);
    expect(await db.select().from(people).where(eq(people.id, other.id))).toHaveLength(1);
    const [after] = await db.select().from(applicants).where(eq(applicants.id, ap.id));
    expect(after.personId).toBeNull();
  });
});
