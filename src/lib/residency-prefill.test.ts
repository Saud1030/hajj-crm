import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { applicants, people } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createPerson } from "@/app/(app)/people/actions";
import { listPeopleForResidency } from "@/app/(app)/residencies/actions";

let a: string, b: string;
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });

describe("residency form pre-fill data", () => {
  it("returns ID number, ID expiry from the hiring record and ID photo, once per person, scoped to the company", async () => {
    setSessionOverride({ userId: "00000000-0000-0000-0000-000000000001", companyId: a, role: "admin", name: "t" } as any);
    const p = await createPerson({ kind: "employee", fullName: "عارف", nationalId: "2122377571" } as any);
    if (!p.ok) throw new Error();
    const q = await createPerson({ kind: "employee", fullName: "بدون سجل", nationalId: "2000000001" } as any);
    if (!q.ok) throw new Error();
    await db.update(people).set({ idPhotoUrl: "/api/file?p=x" }).where(eq(people.id, p.id));
    await db.insert(applicants).values([
      { companyId: a, fullName: "عارف", kind: "employee", personId: p.id, idExpiry: null },
      { companyId: a, fullName: "عارف", kind: "employee", personId: p.id, idExpiry: "2027-05-01" },
    ]);
    const list = await listPeopleForResidency();
    const x = list.filter((r) => r.id === p.id);
    expect(x).toHaveLength(1);
    expect(x[0]).toMatchObject({ nationalId: "2122377571", idExpiry: "2027-05-01", idPhotoUrl: "/api/file?p=x" });
    expect(list.find((r) => r.id === q.id)).toMatchObject({ idExpiry: null, idPhotoUrl: null });
    setSessionOverride({ userId: "00000000-0000-0000-0000-000000000001", companyId: b, role: "admin", name: "t" } as any);
    expect(await listPeopleForResidency()).toHaveLength(0);
  });
});
