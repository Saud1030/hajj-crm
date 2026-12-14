import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, accountRequests } from "@/db/schema";
import { verifyPassword } from "./password";
import { allowAttempt, clearAttempts, TOO_MANY } from "./ratelimit";

const err = (error: string) => ({ ok: false as const, error });

/** Staff password check with attempt limits per account and per address. */
export async function checkStaffLogin(rawEmail: string, password: string, ip: string) {
  const email = rawEmail.trim().toLowerCase();
  const byAccount = `login:${email}`;
  if (!(await allowAttempt(`login-ip:${ip}`, 30)) || !(await allowAttempt(byAccount, 5))) return err(TOO_MANY);
  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (!u) {
    const [r] = await db.select().from(accountRequests).where(and(eq(accountRequests.email, email), eq(accountRequests.status, "pending")));
    if (r && await verifyPassword(password, r.passwordHash)) return err("طلبك بانتظار موافقة المدير");
  }
  if (!u || !u.active || !(await verifyPassword(password, u.passwordHash))) return err("البريد أو كلمة المرور غير صحيحة");
  await clearAttempts(byAccount);
  return { ok: true as const, user: u };
}

/** "Forgot password": flags the account so the admin sees it. Same answer whether or not the email exists. */
export async function requestPasswordReset(rawEmail: string, ip: string) {
  if (!(await allowAttempt(`reset-ip:${ip}`, 5))) return err(TOO_MANY);
  await db.update(users).set({ resetRequestedAt: new Date() }).where(and(eq(users.email, rawEmail.trim().toLowerCase()), eq(users.active, true)));
  return { ok: true as const };
}
