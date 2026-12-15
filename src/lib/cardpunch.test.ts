import { describe, it, expect, beforeAll } from "vitest";
import { eq } from "drizzle-orm";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { applicants, people, projects, projectAssignments, departments, vehicles, attendance, locations } from "@/db/schema";
import { punchByCard } from "./cardpunch";
import { getCard } from "./card";

let a: string, b: string, cardId: string, personId: string, unhired: string, projectId: string;
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  const [dep] = await db.insert(departments).values({ companyId: a, name: "قسم النقل" }).returning();
  const [p] = await db.insert(people).values({ companyId: a, kind: "employee", fullName: "سائق", nationalId: "1000000001", departmentId: dep.id }).returning();
  personId = p.id;
  const [pr] = await db.insert(projects).values({ companyId: a, name: "مشروع منى" }).returning(); projectId = pr.id;
  await db.insert(projectAssignments).values({ companyId: a, projectId, personId });
  await db.insert(vehicles).values({ companyId: a, plate: "ABC 123", kind: "حافلة", currentPersonId: personId });
  const [ap] = await db.insert(applicants).values({ companyId: a, fullName: "سائق", kind: "employee", status: "hired", personId }).returning(); cardId = ap.id;
  const [un] = await db.insert(applicants).values({ companyId: a, fullName: "جديد", kind: "employee" }).returning(); unhired = un.id;
});

describe("card details and attendance by QR scan", () => {
  it("public card shows project, department and vehicle", async () => {
    expect(await getCard(cardId)).toMatchObject({ project: "مشروع منى", department: "قسم النقل", vehicle: "حافلة ABC 123" });
    expect(await getCard(unhired)).toMatchObject({ project: null, department: null, vehicle: null });
  });
  it("first scan checks in (with the assigned project), second checks out, third checks in again", async () => {
    const t0 = new Date("2026-12-09T05:00:00Z");
    const r1 = await punchByCard(a, cardId, "منى", t0);
    expect(r1).toMatchObject({ ok: true, action: "in", name: "سائق" });
    const r2 = await punchByCard(a, cardId, "", new Date("2026-12-09T13:00:00Z"));
    expect(r2).toMatchObject({ ok: true, action: "out" });
    const rows = await db.select().from(attendance).where(eq(attendance.personId, personId));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ projectId, location: "منى" });
    expect(rows[0].checkOut).not.toBeNull();
    expect(await punchByCard(a, cardId, "", new Date("2026-12-09T14:00:00Z"))).toMatchObject({ ok: true, action: "in" });
  });
  it("scan position is saved on the map and becomes the attendance location", async () => {
    await db.delete(attendance).where(eq(attendance.personId, personId));
    const pt = { lat: 21.42251, lng: 39.82621, accuracy: 12 };
    expect(await punchByCard(a, cardId, "", new Date("2026-12-10T05:00:00Z"), pt)).toMatchObject({ ok: true, action: "in" });
    expect(await punchByCard(a, cardId, "", new Date("2026-12-10T13:00:00Z"), pt)).toMatchObject({ ok: true, action: "out" });
    const [row] = await db.select().from(attendance).where(eq(attendance.personId, personId));
    expect(row.location).toBe("GPS 21.423, 39.826");
    expect((await db.select().from(locations).where(eq(locations.personId, personId))).map((l) => l.source).sort()).toEqual(["checkin", "checkout"]);
    // a typed place name wins, and a bad position never blocks the punch
    await db.delete(attendance).where(eq(attendance.personId, personId));
    await punchByCard(a, cardId, "مكتب منى", new Date("2026-12-11T05:00:00Z"), pt);
    expect((await db.select().from(attendance).where(eq(attendance.personId, personId)))[0].location).toBe("مكتب منى");
    await punchByCard(a, cardId, "", new Date("2026-12-11T13:00:00Z"), { lat: 999, lng: 0 });
    expect((await punchByCard(a, cardId, "", new Date("2026-12-11T14:00:00Z"), { lat: NaN, lng: NaN })).ok).toBe(true);
  });
  it("rejects other company, not-yet-employee, bad ids, and ended cards", async () => {
    expect((await punchByCard(b, cardId)).ok).toBe(false);
    expect((await punchByCard(a, unhired)).ok).toBe(false);
    expect((await punchByCard(a, "zzz")).ok).toBe(false);
    await db.update(applicants).set({ status: "terminated" }).where(eq(applicants.id, cardId));
    expect(await punchByCard(a, cardId)).toMatchObject({ ok: false, error: "البطاقة غير سارية" });
  });
});
