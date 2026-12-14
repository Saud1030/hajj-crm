import { createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { applicants } from "@/db/schema";
import { normalizeDigits } from "./normalize";
import { allowAttempt, clearAttempts, TOO_MANY } from "./ratelimit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const err = (error: string) => ({ ok: false as const, error });
const secret = () => {
  const s = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-only-secret-change-me");
  if (!s) throw new Error("SESSION_SECRET must be set in production");
  return s;
};

export const gateCookie = (applicantId: string) => `ap_${applicantId}`;
export const gateToken = (applicantId: string) => createHmac("sha256", secret()).update(`gate:${applicantId}`).digest("hex");
export function gateValid(applicantId: string, token: string | undefined) {
  const want = Buffer.from(gateToken(applicantId)), got = Buffer.from(token ?? "");
  return want.length === got.length && timingSafeEqual(want, got);
}

/** The applicant proves who they are with the ID number they registered with (phone when the file has no ID). */
export async function checkIdentity(applicantId: string, raw: string) {
  if (!UUID.test(applicantId)) return err("الرابط غير صحيح");
  const [a] = await db.select({ nationalId: applicants.nationalId, phone: applicants.phone }).from(applicants).where(eq(applicants.id, applicantId));
  if (!a) return err("الرابط غير صحيح");
  if (!(await allowAttempt(`gate:${applicantId}`, 5))) return err(TOO_MANY);
  const want = a.nationalId || a.phone;
  if (!want || normalizeDigits(raw ?? "") !== normalizeDigits(want)) return err("رقم الهوية غير مطابق للرابط");
  await clearAttempts(`gate:${applicantId}`);
  return { ok: true as const };
}

/** The guides' fixed sign-in page: ID number plus the mobile they registered with, no code sent. One answer for every mismatch, so IDs cannot be probed. */
export async function findGuide(rawId: string, rawPhone: string, ip: string) {
  const nationalId = normalizeDigits(rawId ?? ""), phone = normalizeDigits(rawPhone ?? "");
  if (!/^\d{10}$/.test(nationalId) || phone.length < 9) return err("أدخل رقم الهوية ورقم الجوال");
  if (!(await allowAttempt(`guide-ip:${ip}`, 20)) || !(await allowAttempt(`guide:${nationalId}`, 5))) return err(TOO_MANY);
  const [a] = await db.select({ id: applicants.id, phone: applicants.phone }).from(applicants)
    .where(and(eq(applicants.nationalId, nationalId), eq(applicants.kind, "guide"))).orderBy(desc(applicants.createdAt)).limit(1);
  // Compare the last 9 digits so 05…, 5… and 9665… all match.
  if (!a?.phone || normalizeDigits(a.phone).slice(-9) !== phone.slice(-9)) return err("رقم الهوية أو الجوال غير مطابق");
  await clearAttempts(`guide:${nationalId}`);
  return { ok: true as const, applicantId: a.id };
}
