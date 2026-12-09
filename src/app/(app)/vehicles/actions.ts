"use server";
import { and, eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import type { FormState } from "@/components/ActionForm";

export async function addVehicle(i: { plate: string; kind: string; model?: string; year?: string }) {
  const s = await requireAccess("operations", "w");
  const plate = i.plate?.trim().replace(/\s+/g, " ");
  if (!plate) return { ok: false as const, error: "رقم اللوحة مطلوب" };
  if (!i.kind?.trim()) return { ok: false as const, error: "نوع المركبة مطلوب" };
  const [dup] = await db.select({ id: vehicles.id }).from(vehicles).where(and(eq(vehicles.companyId, s.companyId), eq(vehicles.plate, plate)));
  if (dup) return { ok: false as const, error: "رقم اللوحة مسجل مسبقاً" };
  await db.insert(vehicles).values({ companyId: s.companyId, plate, kind: i.kind.trim(), model: i.model?.trim() || null, year: i.year?.trim() || null });
  return { ok: true as const };
}
export async function listVehicles() {
  const s = await requireAccess("operations", "r");
  return db.select().from(vehicles).where(eq(vehicles.companyId, s.companyId)).orderBy(asc(vehicles.plate));
}
export async function setMaintenance(id: string, on: boolean) {
  const s = await requireAccess("operations", "w");
  const from = on ? "available" : "maintenance";
  await db.update(vehicles).set({ status: on ? "maintenance" : "available" })
    .where(and(eq(vehicles.id, id), eq(vehicles.companyId, s.companyId), eq(vehicles.status, from)));
  revalidatePath("/vehicles");
}
export async function addVehicleAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addVehicle({ plate: String(fd.get("plate")), kind: String(fd.get("kind")), model: String(fd.get("model") ?? ""), year: String(fd.get("year") ?? "") });
  if (r.ok) revalidatePath("/vehicles");
  return r;
}
export async function maintenanceForm(id: string, on: boolean) { await setMaintenance(id, on); }
