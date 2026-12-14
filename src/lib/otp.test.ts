import { describe, it, expect, beforeAll, vi } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { applicants, otpCodes } from "@/db/schema";
import { requestOtp, verifyOtp } from "./otp";
import { sendOtpMessage, watiOtpConfigured } from "./wati";
import { DEMO_APPLICANT_ID, DEMO_NATIONAL_ID } from "./demo";

let id: string, sent: string[] = [];
const send = async (_p: string | null, code: string) => { sent.push(code); return true; };
const at = (min: number) => new Date(Date.parse("2026-12-14T10:00:00Z") + min * 60_000);
beforeAll(async () => {
  const a = await seedCompany(await makeTestDb(), "A");
  id = (await db.insert(applicants).values({ companyId: a, fullName: "س", kind: "guide", nationalId: "1000000008", phone: "0551234567" }).returning())[0].id;
});

describe("applicant one-time code", () => {
  it("signs in once with the right code, stored only as a hash", async () => {
    expect((await requestOtp("١٠٠٠٠٠٠٠٠٨", "a", send, at(0))).ok).toBe(true);
    const code = sent.at(-1)!;
    expect((await db.select().from(otpCodes))[0].codeHash).not.toContain(code);
    expect(await verifyOtp("1000000008", code, at(1))).toEqual({ ok: true, applicantId: id });
    expect((await verifyOtp("1000000008", code, at(1))).ok).toBe(false);
  });
  it("expires and allows only 5 guesses", async () => {
    await requestOtp("1000000008", "b", send, at(30));
    expect((await verifyOtp("1000000008", sent.at(-1)!, at(36))).ok).toBe(false);
    await requestOtp("1000000008", "b", send, at(60));
    const code = sent.at(-1)!, wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) await verifyOtp("1000000008", wrong, at(61));
    expect((await verifyOtp("1000000008", code, at(61))).ok).toBe(false);
  });
  it("does not reveal unknown IDs, and limits resends", async () => {
    const n = sent.length;
    expect((await requestOtp("2000000006", "c", send, at(90))).ok).toBe(true);
    expect(sent.length).toBe(n);
    for (let i = 0; i < 3; i++) await requestOtp("1000000008", "d", send, at(120));
    expect((await requestOtp("1000000008", "d", send, at(121))).ok).toBe(false);
  });
});

describe("demo applicant", () => {
  it("shows the code on screen for the demo record only, without sending", async () => {
    const [c] = await db.select().from(applicants);
    await db.insert(applicants).values({ id: DEMO_APPLICANT_ID, companyId: c.companyId, fullName: "تجريبي", kind: "guide", nationalId: DEMO_NATIONAL_ID, phone: "0500000000" });
    const n = sent.length;
    const r = await requestOtp(DEMO_NATIONAL_ID, "demo", send, at(200));
    if (!r.ok) throw new Error();
    expect(sent.length).toBe(n);
    expect(await verifyOtp(DEMO_NATIONAL_ID, r.demoCode!, at(201))).toEqual({ ok: true, applicantId: DEMO_APPLICANT_ID });
    const real = await requestOtp("1000000008", "demo", send, at(230));
    expect(real.ok && real.demoCode).toBeFalsy();
  });
});

describe("wati sender", () => {
  const env = { WATI_API_ENDPOINT: "https://w.example/1/", WATI_API_TOKEN: "Bearer t", WATI_OTP_TEMPLATE: "otp" };
  it("is off without settings", async () => {
    expect(watiOtpConfigured({})).toBe(false);
    expect(await sendOtpMessage("0551234567", "123456", {})).toBe(false);
  });
  it("posts the template to the international number", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ result: true })));
    expect(await sendOtpMessage("0551234567", "123456", env, f as never)).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://w.example/1/api/v1/sendTemplateMessage?whatsappNumber=966551234567");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer t");
    expect(JSON.parse(init.body as string).parameters).toEqual([{ name: "1", value: "123456" }]);
  });
});
