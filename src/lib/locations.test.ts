import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { eq } from "drizzle-orm";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { attendance } from "@/db/schema";
import { createPerson } from "@/app/(app)/people/actions";
import { generateTrackToken, resolveToken, recordLocation, checkInWithLocation, checkOutWithLocation } from "./locations";
import { latestLocations } from "@/app/(app)/attendance/map/actions";
import { createUser } from "@/app/(app)/hr/users/actions";

let a: string; let b: string; let pa: string; let pb: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role: "admin" as const, name: "t" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  setSessionOverride(s(a)); pa = (await createPerson({ kind: "guide", fullName: "مرشد", nationalId: "1" }) as { id: string }).id;
  setSessionOverride(s(b)); pb = (await createPerson({ kind: "guide", fullName: "آخر", nationalId: "2" }) as { id: string }).id;
});
afterEach(() => setSessionOverride(undefined));

describe("track token", () => {
  it("resolves to the person and is replaced on regenerate", async () => {
    setSessionOverride(s(a));
    const t1 = await generateTrackToken(pa);
    expect(await resolveToken(t1)).toMatchObject({ personId: pa, companyId: a });
    const t2 = await generateTrackToken(pa);
    expect(t2).not.toBe(t1);
    expect(await resolveToken(t1)).toBeNull();
    expect(await resolveToken("bogus")).toBeNull();
  });
  it("cannot generate for another company's person", async () => {
    setSessionOverride(s(a));
    await expect(generateTrackToken(pb)).rejects.toThrow();
  });
});

describe("recordLocation", () => {
  it("rejects out-of-range coordinates and NaN", async () => {
    expect((await recordLocation(a, pa, { lat: 91, lng: 10 }, "live")).ok).toBe(false);
    expect((await recordLocation(a, pa, { lat: 10, lng: 181 }, "live")).ok).toBe(false);
    expect((await recordLocation(a, pa, { lat: NaN, lng: 10 }, "live")).ok).toBe(false);
  });
  it("rejects a person from another company", async () => {
    expect((await recordLocation(a, pb, { lat: 21.4, lng: 39.8 }, "live")).ok).toBe(false);
  });
});

describe("latestLocations", () => {
  it("returns only the newest ping per person, own company only", async () => {
    await recordLocation(a, pa, { lat: 21.40, lng: 39.80 }, "live");
    await recordLocation(a, pa, { lat: 21.50, lng: 39.90 }, "live");
    await recordLocation(b, pb, { lat: 24.0, lng: 46.0 }, "live");
    setSessionOverride(s(a));
    const rows = await latestLocations();
    expect(rows.length).toBe(1);
    expect(rows[0]).toMatchObject({ personId: pa, lat: 21.5, lng: 39.9 });
  });
});

describe("check in / out", () => {
  it("check-in creates one attendance record per day; check-out closes it", async () => {
    const p = { lat: 21.4225, lng: 39.8262, accuracy: 12 };
    expect(await checkInWithLocation(a, pa, p)).toMatchObject({ ok: true, already: false });
    expect(await checkInWithLocation(a, pa, p)).toMatchObject({ ok: true, already: true });
    expect((await db.select().from(attendance).where(eq(attendance.personId, pa))).length).toBe(1);
    expect((await checkOutWithLocation(a, pa, p)).ok).toBe(true);
    const [row] = await db.select().from(attendance).where(eq(attendance.personId, pa));
    expect(row.checkOut).not.toBeNull();
    expect((await checkOutWithLocation(a, pa, p)).ok).toBe(false);
  });
});

describe("field users", () => {
  it("field user requires a person of the same company", async () => {
    setSessionOverride(s(a));
    expect((await createUser({ name: "ف", email: "f@x.com", password: "12345678", role: "field" })).ok).toBe(false);
    expect((await createUser({ name: "ف", email: "f@x.com", password: "12345678", role: "field", personId: pb })).ok).toBe(false);
    expect((await createUser({ name: "ف", email: "f@x.com", password: "12345678", role: "field", personId: pa })).ok).toBe(true);
  });
});
