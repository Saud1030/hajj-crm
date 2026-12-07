import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/session";
import { resolveToken, recordLocation, checkInWithLocation, checkOutWithLocation } from "@/lib/locations";

async function identify(token?: string) {
  if (token) { const p = await resolveToken(token); return p ? { companyId: p.companyId, personId: p.personId } : null; }
  const s = await getSession();
  if (!s || s.role !== "field") return null;
  const [u] = await db.select({ personId: users.personId, active: users.active }).from(users).where(eq(users.id, s.userId));
  return u?.personId && u.active ? { companyId: s.companyId, personId: u.personId } : null;
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null) as { token?: string; action?: string; lat?: number; lng?: number; accuracy?: number } | null;
  if (!b) return Response.json({ error: "طلب غير صحيح" }, { status: 400 });
  const who = await identify(b.token);
  if (!who) return Response.json({ error: "الرابط غير صالح أو الحساب غير مفعّل" }, { status: 401 });
  const pt = { lat: b.lat as number, lng: b.lng as number, accuracy: b.accuracy };
  const r = b.action === "checkin" ? await checkInWithLocation(who.companyId, who.personId, pt)
    : b.action === "checkout" ? await checkOutWithLocation(who.companyId, who.personId, pt)
    : await recordLocation(who.companyId, who.personId, pt, "live");
  return Response.json(r, { status: r.ok ? 200 : 400 });
}
