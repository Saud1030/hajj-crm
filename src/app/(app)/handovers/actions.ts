"use server";
import { and, eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { handovers, vehicles, people } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { todayInRiyadh } from "@/lib/expiry";
import type { FormState } from "@/components/ActionForm";

type Err = { ok: false; error: string };
const bad = (error: string): Err => ({ ok: false, error });

/** Hand a vehicle or a free-text item to a person. A vehicle must be available. */
export async function deliver(i: { personId: string; vehicleId?: string; itemName?: string; date?: string; notes?: string }) {
  const s = await requireAccess("operations", "w");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  const date = i.date || todayInRiyadh();
  if (i.vehicleId) {
    if (!/^[0-9a-f-]{36}$/i.test(i.vehicleId)) return bad("المركبة غير موجودة");
    // Conditional update: only one concurrent delivery can win the vehicle.
    const got = await db.update(vehicles).set({ status: "assigned", currentPersonId: i.personId })
      .where(and(eq(vehicles.id, i.vehicleId), eq(vehicles.companyId, s.companyId), eq(vehicles.status, "available")))
      .returning({ id: vehicles.id });
    if (got.length === 0) return bad("المركبة غير متاحة للتسليم");
  } else if (!i.itemName?.trim()) return bad("اختر مركبة أو اكتب اسم الصنف");
  await db.insert(handovers).values({ companyId: s.companyId, kind: "delivery", vehicleId: i.vehicleId || null, itemName: i.vehicleId ? null : i.itemName!.trim(), personId: i.personId, date, notes: i.notes?.trim() || null, createdBy: s.userId });
  return { ok: true as const };
}
/** Receive a vehicle back from whoever holds it; the holder is taken from the vehicle. */
export async function receiveVehicle(i: { vehicleId: string; date?: string; notes?: string }) {
  const s = await requireAccess("operations", "w");
  if (!/^[0-9a-f-]{36}$/i.test(i.vehicleId)) return bad("المركبة غير موجودة");
  const [v] = await db.select().from(vehicles).where(and(eq(vehicles.id, i.vehicleId), eq(vehicles.companyId, s.companyId)));
  if (!v || v.status !== "assigned" || !v.currentPersonId) return bad("المركبة ليست في العهدة");
  const got = await db.update(vehicles).set({ status: "available", currentPersonId: null })
    .where(and(eq(vehicles.id, v.id), eq(vehicles.status, "assigned"))).returning({ id: vehicles.id });
  if (got.length === 0) return bad("المركبة ليست في العهدة");
  await db.insert(handovers).values({ companyId: s.companyId, kind: "receipt", vehicleId: v.id, personId: v.currentPersonId, date: i.date || todayInRiyadh(), notes: i.notes?.trim() || null, createdBy: s.userId });
  return { ok: true as const };
}
export async function listHandovers() {
  const s = await requireAccess("operations", "r");
  return db.select({ id: handovers.id, kind: handovers.kind, date: handovers.date, notes: handovers.notes, itemName: handovers.itemName, plate: vehicles.plate, vehicleKind: vehicles.kind, personName: people.fullName })
    .from(handovers).innerJoin(people, eq(people.id, handovers.personId)).leftJoin(vehicles, eq(vehicles.id, handovers.vehicleId))
    .where(eq(handovers.companyId, s.companyId)).orderBy(desc(handovers.date), desc(handovers.createdAt));
}
export async function vehiclesByStatus(status: "available" | "assigned") {
  const s = await requireAccess("operations", "r");
  return db.select({ id: vehicles.id, plate: vehicles.plate, kind: vehicles.kind, holder: people.fullName })
    .from(vehicles).leftJoin(people, eq(people.id, vehicles.currentPersonId))
    .where(and(eq(vehicles.companyId, s.companyId), eq(vehicles.status, status)));
}
export async function deliverAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await deliver({ personId: String(fd.get("personId")), vehicleId: String(fd.get("vehicleId") ?? "") || undefined, itemName: String(fd.get("itemName") ?? ""), date: String(fd.get("date") ?? ""), notes: String(fd.get("notes") ?? "") });
  if (r.ok) { revalidatePath("/handovers"); revalidatePath("/vehicles"); }
  return r;
}
export async function receiveAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await receiveVehicle({ vehicleId: String(fd.get("vehicleId")), date: String(fd.get("date") ?? ""), notes: String(fd.get("notes") ?? "") });
  if (r.ok) { revalidatePath("/handovers"); revalidatePath("/vehicles"); }
  return r;
}
