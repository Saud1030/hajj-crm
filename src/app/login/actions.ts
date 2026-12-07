"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import { setSessionCookie, clearSessionCookie } from "@/lib/session";
import type { FormState } from "@/components/ActionForm";

export async function loginAction(_p: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (!u || !u.active || !(await verifyPassword(password, u.passwordHash))) return { ok: false, error: "البريد أو كلمة المرور غير صحيحة" };
  await setSessionCookie({ userId: u.id, companyId: u.companyId, role: u.role, name: u.name });
  redirect("/");
}
export async function logoutAction() { await clearSessionCookie(); redirect("/login"); }
