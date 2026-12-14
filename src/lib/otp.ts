import { createHmac, randomInt } from "node:crypto";
import { and, desc, eq, isNull, lt, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { applicants, otpCodes } from "@/db/schema";
import { normalizeDigits } from "./normalize";
import { allowAttempt, TOO_MANY } from "./ratelimit";
import { sendOtpMessage } from "./wati";
import { DEMO_APPLICANT_ID, DEMO_NATIONAL_ID } from "./demo";

const err = (error: string) => ({ ok: false as const, error });
const BAD_CODE = "الرمز غير صحيح أو انتهت صلاحيته";
const hash = (applicantId: string, code: string) =>
  createHmac("sha256", process.env.SESSION_SECRET || "dev-only-secret-change-me").update(`${applicantId}:${code}`).digest("hex");

async function latestApplicant(nationalId: string) {
  const [a] = await db.select({ id: applicants.id, companyId: applicants.companyId, phone: applicants.phone })
    .from(applicants).where(eq(applicants.nationalId, nationalId)).orderBy(desc(applicants.createdAt)).limit(1);
  return a;
}

/** Sends a code to the registered phone. The answer is the same for unknown IDs, so IDs cannot be probed. */
export async function requestOtp(rawId: string, ip: string, send: (phone: string | null, code: string) => Promise<boolean> = sendOtpMessage, now = new Date()) {
  const nationalId = normalizeDigits(rawId ?? "");
  if (!/^\d{10}$/.test(nationalId)) return err("أدخل رقم هوية من 10 أرقام");
  if (!(await allowAttempt(`otp-ip:${ip}`, 10, 15, now)) || !(await allowAttempt(`otp:${nationalId}`, nationalId === DEMO_NATIONAL_ID ? 20 : 3, 15, now))) return err(TOO_MANY);
  const a = await latestApplicant(nationalId);
  let demoCode: string | undefined;
  if (a?.phone) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    await db.delete(otpCodes).where(eq(otpCodes.applicantId, a.id));
    await db.insert(otpCodes).values({ companyId: a.companyId, applicantId: a.id, codeHash: hash(a.id, code), expiresAt: new Date(now.getTime() + 5 * 60_000) });
    if (a.id === DEMO_APPLICANT_ID) demoCode = code;
    else await send(a.phone, code);
  }
  return { ok: true as const, demoCode };
}

/** Checks a code (5 tries, 5 minutes, single use) and returns the applicant it belongs to. */
export async function verifyOtp(rawId: string, rawCode: string, now = new Date()) {
  const a = await latestApplicant(normalizeDigits(rawId ?? ""));
  const code = normalizeDigits(rawCode ?? "");
  if (!a || !/^\d{6}$/.test(code)) return err(BAD_CODE);
  const [row] = await db.update(otpCodes).set({ attempts: sql`${otpCodes.attempts} + 1` })
    .where(and(eq(otpCodes.applicantId, a.id), isNull(otpCodes.usedAt), lt(otpCodes.attempts, 5), gt(otpCodes.expiresAt, now)))
    .returning();
  if (!row || row.codeHash !== hash(a.id, code)) return err(BAD_CODE);
  const [used] = await db.update(otpCodes).set({ usedAt: now }).where(and(eq(otpCodes.id, row.id), isNull(otpCodes.usedAt))).returning({ id: otpCodes.id });
  return used ? { ok: true as const, applicantId: a.id } : err(BAD_CODE);
}
