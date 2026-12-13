import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { eq } from "drizzle-orm";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { applicants, registrationLinks } from "@/db/schema";
import { registerViaLink, linkByToken } from "./join";
import { createLink, setLinkActive, setLinkCapacity, listLinks } from "@/app/(app)/recruitment/link/actions";

let a: string; let b: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role: "admin" as const, name: "t" });
const ph = (cid: string, k: string) => `/api/file?p=${encodeURIComponent(`${cid}/join/${k}.jpg`)}`;
const person = (n: number, cid = a) => ({ photoUrl: ph(cid, "p" + n), idPhotoUrl: ph(cid, "i" + n), fullName: `مرشح ${n}`, phone: "05000000" + String(n).padStart(2, "0"), kind: "employee" as const, nationalId: "1" + String(n).padStart(9, "0") });
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });
afterEach(() => setSessionOverride(undefined));

describe("capacity-limited registration link", () => {
  it("stores nationality and profession and lists photos for the control panel", async () => {
    setSessionOverride(s(a));
    const r = await createLink(3); if (!r.ok) throw new Error();
    expect((await registerViaLink(r.token, { ...person(60), fullName: "سعد", nationality: "ميانمار", profession: "سائق سيارة" })).ok).toBe(true);
    const { listApplicants } = await import("@/app/(app)/recruitment/actions");
    const row = (await listApplicants()).find((x) => x.nationalId === person(60).nationalId)!;
    expect(row).toMatchObject({ nationality: "ميانمار", profession: "سائق سيارة", photoUrl: person(60).photoUrl, idPhotoUrl: person(60).idPhotoUrl });
  });
  it("accepts registrations until capacity, then closes", async () => {
    setSessionOverride(s(a));
    const r = await createLink(2); if (!r.ok) throw new Error();
    expect((await registerViaLink(r.token, person(1))).ok).toBe(true);
    expect((await registerViaLink(r.token, person(2))).ok).toBe(true);
    const third = await registerViaLink(r.token, person(3));
    expect(third.ok).toBe(false);
    expect((await linkByToken(r.token))!.used).toBe(2);
    const rows = await db.select().from(applicants).where(eq(applicants.companyId, a));
    expect(rows.filter((x) => x.fullName.startsWith("مرشح"))).toHaveLength(2);
    expect(rows[0].status).toBe("new");
  });

  it("requires both photos and only accepts this company's uploaded files", async () => {
    setSessionOverride(s(a));
    const r = await createLink(5); if (!r.ok) throw new Error();
    expect((await registerViaLink(r.token, { ...person(40), photoUrl: "" })).ok).toBe(false);
    expect((await registerViaLink(r.token, { ...person(41), idPhotoUrl: undefined })).ok).toBe(false);
    expect((await registerViaLink(r.token, { ...person(42), photoUrl: "https://evil.example/x.jpg" })).ok).toBe(false);
    expect((await registerViaLink(r.token, { ...person(43), idPhotoUrl: ph(b, "x") })).ok).toBe(false);
    expect((await registerViaLink(r.token, { ...person(44), photoUrl: `/api/file?p=${encodeURIComponent(a + "/join/../x")}` })).ok).toBe(false);
    expect((await linkByToken(r.token))!.used).toBe(0);
    expect((await registerViaLink(r.token, person(45))).ok).toBe(true);
    const row = (await db.select().from(applicants).where(eq(applicants.nationalId, person(45).nationalId)))[0];
    expect(row.photoUrl).toBe(person(45).photoUrl);
    expect(row.idPhotoUrl).toBe(person(45).idPhotoUrl);
  });

  it("never exceeds capacity under concurrent submits", async () => {
    setSessionOverride(s(a));
    const r = await createLink(3); if (!r.ok) throw new Error();
    const res = await Promise.all([10, 11, 12, 13, 14, 15].map((n) => registerViaLink(r.token, person(n))));
    expect(res.filter((x) => x.ok)).toHaveLength(3);
    expect((await linkByToken(r.token))!.used).toBe(3);
  });

  it("rejects duplicates, missing fields, unknown and stopped links", async () => {
    setSessionOverride(s(a));
    const r = await createLink(5); if (!r.ok) throw new Error();
    expect((await registerViaLink(r.token, person(20))).ok).toBe(true);
    expect((await registerViaLink(r.token, person(20))).ok).toBe(false);
    expect((await registerViaLink(r.token, { ...person(21), phone: "" })).ok).toBe(false);
    expect((await registerViaLink(r.token, { ...person(22), nationalId: "٣٣٣" })).ok).toBe(true);
    expect((await registerViaLink(r.token, { ...person(23), nationalId: "333" })).ok).toBe(false);
    expect((await linkByToken(r.token))!.used).toBe(2);
    expect((await registerViaLink("nope-nope-nope", person(24))).ok).toBe(false);
    await setLinkActive((await linkByToken(r.token))!.id, false);
    expect((await registerViaLink(r.token, person(25))).ok).toBe(false);
  });

  it("a new link stops the old one; capacity cannot drop below used; tenants are isolated", async () => {
    setSessionOverride(s(a));
    const r1 = await createLink(2); if (!r1.ok) throw new Error();
    await registerViaLink(r1.token, person(30));
    const r2 = await createLink(2); if (!r2.ok) throw new Error();
    expect((await registerViaLink(r1.token, person(31))).ok).toBe(false);
    const l1 = (await linkByToken(r1.token))!;
    expect((await setLinkCapacity(l1.id, 0)).ok).toBe(false);
    expect((await setLinkCapacity(l1.id, 1)).ok).toBe(true);
    setSessionOverride(s(b));
    expect((await listLinks()).find((l) => l.token === r2.token)).toBeUndefined();
    expect((await setLinkCapacity(l1.id, 9)).ok).toBe(false);
    // same national id in another company is not a duplicate
    const rb = await createLink(1); if (!rb.ok) throw new Error();
    expect((await registerViaLink(rb.token, person(30, b))).ok).toBe(true);
  });
});

import { getCard, cardNo } from "./card";
describe("auto-issued card", () => {
  it("registration returns a card id; public card data has no ID number or phone and goes invalid when ended", async () => {
    setSessionOverride(s(a));
    const r = await createLink(1); if (!r.ok) throw new Error();
    const reg = await registerViaLink(r.token, { ...person(70), fullName: "صاحب بطاقة", profession: "مرشد" });
    if (!reg.ok) throw new Error(reg.error);
    const c = await getCard(reg.cardId);
    expect(c).toMatchObject({ fullName: "صاحب بطاقة", kind: "employee", profession: "مرشد", valid: true, no: cardNo(reg.cardId) });
    expect(Object.keys(c!)).not.toContain("nationalId");
    expect(Object.keys(c!)).not.toContain("phone");
    expect(c!.no).toMatch(/^MH-[0-9A-F]{8}$/);
    await db.update(applicants).set({ status: "terminated" }).where(eq(applicants.id, reg.cardId));
    expect((await getCard(reg.cardId))!.valid).toBe(false);
  });
  it("rejects malformed ids", async () => { expect(await getCard("nope")).toBeNull(); });
});

import { parseMrz, mergeIdText } from "./idscan";
describe("MRZ dates", () => {
  it("reads birth and expiry from the machine-readable line", () => {
    const m = parseMrz("I<SAU1234567890<<<<<<<<<<<<<<<\n8505123M3207152SAU<<<<<<<<<<<6\nALI<<AHMED<<<<<<<<<<<<<<<<<<<<");
    expect(m.birthDate).toBe("1985-05-12");
    expect(m.idExpiry).toBe("2032-07-15");
    expect(mergeIdText([{ eng: "8505123M3207152SAU", ara: "" }]).birthDate).toBe("1985-05-12");
  });
  it("ignores impossible dates", () => { expect(parseMrz("8513993M3207152SAU").birthDate).toBeNull(); });
});
