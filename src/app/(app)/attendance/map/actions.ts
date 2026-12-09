"use server";
import { and, eq, gte, desc } from "drizzle-orm";
import { db } from "@/db";
import { locations, people } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { todayInRiyadh } from "@/lib/expiry";

/** Newest GPS ping per person today (Riyadh day), own company only. */
export async function latestLocations(date = todayInRiyadh()) {
  const s = await requireAccess("attendance", "r");
  const since = new Date(`${date}T00:00:00+03:00`);
  const rows = await db.select({ personId: locations.personId, fullName: people.fullName, kind: people.kind, lat: locations.lat, lng: locations.lng, accuracy: locations.accuracy, source: locations.source, recordedAt: locations.recordedAt })
    .from(locations).innerJoin(people, eq(people.id, locations.personId))
    .where(and(eq(locations.companyId, s.companyId), gte(locations.recordedAt, since))).orderBy(desc(locations.recordedAt));
  const seen = new Set<string>();
  const out = [];
  for (const r of rows) {
    if (seen.has(r.personId)) continue;
    seen.add(r.personId);
    out.push({ personId: r.personId, fullName: r.fullName, kind: r.kind, lat: Number(r.lat), lng: Number(r.lng), accuracy: r.accuracy ? Number(r.accuracy) : null, source: r.source, recordedAt: r.recordedAt.toISOString() });
  }
  return out;
}
