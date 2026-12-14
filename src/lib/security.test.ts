import { describe, it, expect, beforeAll } from "vitest";
import { eq } from "drizzle-orm";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { users, applicants, interviewSlots } from "@/db/schema";
import { hashPassword } from "./password";
import { allowAttempt } from "./ratelimit";
import { checkStaffLogin, requestPasswordReset } from "./signin";
import { selfBook } from "./selfbook";

let a: string;
beforeAll(async () => {
  a = await seedCompany(await makeTestDb(), "A");
  await db.insert(users).values({ companyId: a, name: "م", email: "m@x.com", passwordHash: await hashPassword("right-pass"), role: "admin" });
});

describe("attempt limits", () => {
  it("allows max per window, then frees up later", async () => {
    const t = new Date("2026-12-14T10:00:00Z");
    for (let i = 0; i < 3; i++) expect(await allowAttempt("k", 3, 15, t)).toBe(true);
    expect(await allowAttempt("k", 3, 15, t)).toBe(false);
    expect(await allowAttempt("k", 3, 15, new Date("2026-12-14T10:20:00Z"))).toBe(true);
  });
  it("locks an account after 5 wrong passwords, even for the right one", async () => {
    for (let i = 0; i < 5; i++) expect((await checkStaffLogin("m@x.com", "bad", "1")).ok).toBe(false);
    const r = await checkStaffLogin("M@x.com", "right-pass", "1");
    expect(r.ok).toBe(false);
  });
  it("a success resets the account counter", async () => {
    await db.insert(users).values({ companyId: a, name: "n", email: "n@x.com", passwordHash: await hashPassword("right-pass"), role: "hr" });
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) await checkStaffLogin("n@x.com", "bad", `n${i}`);
      expect((await checkStaffLogin("n@x.com", "right-pass", `n${i}`)).ok).toBe(true);
    }
  });
  it("forgot password flags real accounts and answers the same for unknown ones", async () => {
    expect((await requestPasswordReset("m@x.com", "2")).ok).toBe(true);
    expect((await requestPasswordReset("nobody@x.com", "2")).ok).toBe(true);
    const [u] = await db.select().from(users).where(eq(users.email, "m@x.com"));
    expect(u.resetRequestedAt).not.toBeNull();
  });
  it("stops guessing the 4 digits", async () => {
    const [p] = await db.insert(applicants).values({ companyId: a, fullName: "س", kind: "guide", phone: "0551234567" }).returning();
    const [s] = await db.insert(interviewSlots).values({ companyId: a, date: "2026-12-20", startTime: "10:00", endTime: "10:30" }).returning();
    for (let i = 0; i < 5; i++) await selfBook(p.id, s.id, "0000", "2026-12-14");
    expect((await selfBook(p.id, s.id, "4567", "2026-12-14")).ok).toBe(false);
  });
});
