"use server";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/guard";
import { punchByCard } from "@/lib/cardpunch";
import type { Point } from "@/lib/locations";

export async function punchAction(cardId: string, location?: string, pt?: Point) {
  const s = await requireAccess("attendance", "w");
  const r = await punchByCard(s.companyId, cardId, location, new Date(), pt);
  if (r.ok) revalidatePath("/attendance");
  return r;
}
