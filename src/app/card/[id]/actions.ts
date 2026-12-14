"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { selfBookCustom } from "@/lib/selfbook";
import { checkIdentity, gateCookie, gateToken, gateValid } from "@/lib/applicant-gate";
import { todayInRiyadh } from "@/lib/expiry";
import { getSession } from "@/lib/session";
import { getCardStaffInfo } from "@/lib/card";
import type { FormState } from "@/components/ActionForm";

export async function identifyAction(applicantId: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await checkIdentity(applicantId, String(fd.get("nationalId") ?? ""));
  if (!r.ok) return r;
  (await cookies()).set(gateCookie(applicantId), gateToken(applicantId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  revalidatePath(`/card/${applicantId}`);
  return r;
}
export async function selfBookAction(applicantId: string, _p: FormState, fd: FormData): Promise<FormState> {
  // The page is open to the applicant (after entering their ID) and to staff of the same company.
  const s = await getSession();
  const staff = s && s.role !== "field" ? await getCardStaffInfo(applicantId, s.companyId) : null;
  if (!staff && !gateValid(applicantId, (await cookies()).get(gateCookie(applicantId))?.value)) return { ok: false, error: "أدخل رقم هويتك أولاً" };
  const r = await selfBookCustom(applicantId, String(fd.get("date") ?? ""), String(fd.get("time") ?? ""), todayInRiyadh());
  if (r.ok) revalidatePath(`/card/${applicantId}`);
  return r;
}
