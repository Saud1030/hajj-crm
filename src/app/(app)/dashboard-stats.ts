"use server";
import { and, eq, count } from "drizzle-orm";
import { db } from "@/db";
import { people, tasks } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { listResidencies } from "./residencies/actions";
import { todayInRiyadh } from "@/lib/expiry";

export async function dashboardStats(today = todayInRiyadh()) {
  const s = await requireAccess("dashboard", "r");
  const [emp] = await db.select({ n: count() }).from(people).where(and(eq(people.companyId, s.companyId), eq(people.kind, "employee")));
  const [gd] = await db.select({ n: count() }).from(people).where(and(eq(people.companyId, s.companyId), eq(people.kind, "guide")));
  const [ot] = await db.select({ n: count() }).from(tasks).where(and(eq(tasks.companyId, s.companyId), eq(tasks.status, "open")));
  const res = await listResidencies(today);
  return { employees: emp.n, guides: gd.n, expiring: res.filter((r) => r.status === "expiring").length, expired: res.filter((r) => r.status === "expired").length, openTasks: ot.n };
}
