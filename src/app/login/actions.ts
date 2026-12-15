"use server";
import { redirect } from "next/navigation";
import { checkStaffLogin, requestPasswordReset } from "@/lib/signin";
import { clientIp } from "@/lib/ip";
import { setSessionCookie, clearSessionCookie } from "@/lib/session";
import type { FormState } from "@/components/ActionForm";

export async function loginAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await checkStaffLogin(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""), await clientIp());
  if (!r.ok) return r;
  const u = r.user;
  await setSessionCookie({ userId: u.id, companyId: u.companyId, role: u.role, roles: [u.role, ...(u.extraRoles ?? [])], name: u.name });
  redirect("/");
}
export async function forgotAction(_p: FormState, fd: FormData): Promise<FormState> {
  return requestPasswordReset(String(fd.get("email") ?? ""), await clientIp());
}
export async function logoutAction() { await clearSessionCookie(); redirect("/login"); }
