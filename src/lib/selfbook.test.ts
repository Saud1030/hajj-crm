import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { applicants, interviewSlots } from "@/db/schema";
import { getMyInterview, selfBook, selfBookCustom } from "./selfbook";

let a: string, s1: string, s2: string, sFull: string, past: string, x: string, y: string;
const T = "2026-12-13";
const mk = async (name: string, phone: string, status: "new" | "hired" = "new") => (await db.insert(applicants).values({ companyId: a, fullName: name, kind: "employee", phone, status }).returning({ id: applicants.id }))[0].id;
const slot = async (date: string, cap: number, start = "10:00") => (await db.insert(interviewSlots).values({ companyId: a, date, startTime: start, endTime: "10:30", capacity: String(cap) }).returning({ id: interviewSlots.id }))[0].id;
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A");
  s1 = await slot("2026-12-20", 5, "09:00"); s2 = await slot("2026-12-21", 5, "11:00"); sFull = await slot("2026-12-22", 1); past = await slot("2026-12-01", 5);
  x = await mk("س", "0551234567"); y = await mk("ص", "0507654321");
});

describe("applicant self-service interview", () => {
  it("lists only future slots with room; no appointment yet", async () => {
    const r = (await getMyInterview(x, T))!;
    expect(r.appointment).toBeNull();
    expect(r.slots.map((s) => s.id).sort()).toEqual([s1, s2, sFull].sort());
  });
  it("needs the right last 4 phone digits", async () => {
    expect((await selfBook(x, s1, "0000", T)).ok).toBe(false);
    expect((await selfBook(x, s1, "", T)).ok).toBe(false);
    expect((await selfBook(x, s1, "٤٥٦٧", T)).ok).toBe(true); // Arabic digits accepted
  });
  it("shows the booked appointment and moves it without leaving a duplicate", async () => {
    expect((await getMyInterview(x, T))!.appointment?.date).toBe("2026-12-20");
    expect((await selfBook(x, s1, "4567", T)).ok).toBe(false); // same slot
    expect((await selfBook(x, s2, "4567", T)).ok).toBe(true);
    const r = (await getMyInterview(x, T))!;
    expect(r.appointment?.date).toBe("2026-12-21");
    expect(r.slots.some((s) => s.id === s1)).toBe(true); // old slot is free again
  });
  it("rejects past, full, unknown and hired", async () => {
    expect((await selfBook(y, past, "4321", T)).ok).toBe(false);
    expect((await selfBook(y, sFull, "4321", T)).ok).toBe(true);
    const z = await mk("ع", "0501112222");
    expect((await selfBook(z, sFull, "2222", T)).ok).toBe(false); // now full
    expect((await selfBook(z, "00000000-0000-0000-0000-000000000000", "2222", T)).ok).toBe(false);
    const h = await mk("م", "0503334444", "hired");
    expect((await selfBook(h, s1, "4444", T)).ok).toBe(false);
    expect((await getMyInterview(h, T))!.canChange).toBe(false);
  });
});

describe("applicant picks their own day and hour", () => {
  it("books any future day/time with nothing else asked, and moving it keeps one scheduled appointment", async () => {
    const z = await mk("ع", "0501112233");
    expect((await selfBookCustom(z, "2026-12-30", "14:15", T)).ok).toBe(true);
    let r = (await getMyInterview(z, T))!;
    expect(r.appointment).toMatchObject({ date: "2026-12-30", start: "14:15", end: "14:45" });
    expect((await selfBookCustom(z, "2026-12-31", "09:00", T)).ok).toBe(true);
    r = (await getMyInterview(z, T))!;
    expect(r.appointment).toMatchObject({ date: "2026-12-31", start: "09:00" });
  });
  it("rejects past days, bad input and non-eligible applicants", async () => {
    const z = await mk("ف", "0501112244");
    expect((await selfBookCustom(z, "2026-12-01", "10:00", T)).ok).toBe(false);
    expect((await selfBookCustom(z, "2026-12-30", "25:00", T)).ok).toBe(false);
    expect((await selfBookCustom(z, "", "", T)).ok).toBe(false);
    const h = await mk("ه", "0501112255", "hired");
    expect((await selfBookCustom(h, "2026-12-30", "10:00", T)).ok).toBe(false);
  });
});
