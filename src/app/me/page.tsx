import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, people } from "@/db/schema";
import { getSession } from "@/lib/session";
import Tracker from "@/components/Tracker";

export default async function Me() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "field") redirect("/");
  const [u] = await db.select({ personId: users.personId }).from(users).where(eq(users.id, s.userId));
  const [p] = u?.personId ? await db.select({ fullName: people.fullName }).from(people).where(eq(people.id, u.personId)) : [];
  return <Tracker name={p?.fullName ?? s.name} />;
}
