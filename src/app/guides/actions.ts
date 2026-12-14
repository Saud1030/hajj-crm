"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findGuide, gateCookie, gateToken } from "@/lib/applicant-gate";
import { clientIp } from "@/lib/ip";
import type { FormState } from "@/components/ActionForm";

export async function guideLoginAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await findGuide(String(fd.get("nationalId") ?? ""), String(fd.get("phone") ?? ""), await clientIp());
  if (!r.ok) return r;
  (await cookies()).set(gateCookie(r.applicantId), gateToken(r.applicantId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  redirect(`/card/${r.applicantId}`);
}
