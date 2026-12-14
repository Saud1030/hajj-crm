"use server";
import { redirect } from "next/navigation";
import { requestOtp, verifyOtp } from "@/lib/otp";
import { clientIp } from "@/lib/ip";
import { watiOtpConfigured } from "@/lib/wati";
import { DEMO_NATIONAL_ID } from "@/lib/demo";
import { normalizeDigits } from "@/lib/normalize";

export type OtpState = { step: "id" | "code"; nationalId?: string; error?: string; demoCode?: string };

export async function applicantLoginAction(prev: OtpState, fd: FormData): Promise<OtpState> {
  const nationalId = String(fd.get("nationalId") ?? prev.nationalId ?? "");
  if (!watiOtpConfigured() && normalizeDigits(nationalId) !== DEMO_NATIONAL_ID) return { step: "id", error: "الدخول برمز التحقق غير مفعّل بعد، متاح للحساب التجريبي فقط" };
  if (fd.get("step") !== "code") {
    const r = await requestOtp(nationalId, await clientIp());
    return r.ok ? { step: "code", nationalId, demoCode: r.demoCode } : { step: "id", error: r.error };
  }
  const r = await verifyOtp(nationalId, String(fd.get("code") ?? ""));
  if (!r.ok) return { step: "code", nationalId, error: r.error, demoCode: prev.demoCode };
  redirect(`/card/${r.applicantId}`);
}
