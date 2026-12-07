import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { accountRequests, companies, users } from "@/db/schema";
import { hashPassword } from "./password";
import { normalizeDigits } from "./normalize";

const err = (error: string) => ({ ok: false as const, error });
const MAX_PENDING = 100;

/** Public: someone asks for an account. Stores a hashed password; the person cannot sign in until an admin approves. */
export async function submitAccountRequest(i: { name: string; email: string; phone?: string; password: string }) {
  const name = i.name?.trim();
  const email = i.email?.trim().toLowerCase();
  if (!name) return err("الاسم مطلوب");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("أدخل بريداً إلكترونياً صحيحاً");
  if (!i.password || i.password.length < 8) return err("كلمة المرور 8 أحرف على الأقل");
  const [company] = await db.select({ id: companies.id }).from(companies).orderBy(asc(companies.createdAt)).limit(1);
  if (!company) return err("النظام غير مهيأ");
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (u) return err("هذا البريد لديه حساب بالفعل");
  const [dup] = await db.select({ id: accountRequests.id }).from(accountRequests).where(and(eq(accountRequests.email, email), eq(accountRequests.status, "pending")));
  if (dup) return err("لديك طلب بانتظار موافقة المدير");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(accountRequests).where(and(eq(accountRequests.companyId, company.id), eq(accountRequests.status, "pending")));
  if (n >= MAX_PENDING) return err("عدد الطلبات كبير حالياً، تواصل مع المدير");
  await db.insert(accountRequests).values({
    companyId: company.id, name, email, phone: i.phone ? normalizeDigits(i.phone) || null : null, passwordHash: await hashPassword(i.password),
  });
  return { ok: true as const };
}
