"use server";
import { redirect } from "next/navigation";
import { requestOtp, verifyOtp } from "@/lib/otp";
import { clientIp } from "@/lib/ip";
import { watiOtpConfigured } from "@/lib/wati";

export type OtpState = { step: "id" | "code"; nationalId?: string; error?: string };

export async function applicantLoginAction(prev: OtpState, fd: FormData): Promise<OtpState> {
  if (!watiOtpConfigured()) return { step: "id", error: "الدخول برمز التحقق غير مفعّل بعد" };
  const nationalId = String(fd.get("nationalId") ?? prev.nationalId ?? "");
  if (fd.get("step") !== "code") {
    const r = await requestOtp(nationalId, await clientIp());
    return r.ok ? { step: "code", nationalId } : { step: "id", error: r.error };
  }
  const r = await verifyOtp(nationalId, String(fd.get("code") ?? ""));
  if (!r.ok) return { step: "code", nationalId, error: r.error };
  redirect(`/card/${r.applicantId}`);
}
