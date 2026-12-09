"use server";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/guard";
import { punchByCard } from "@/lib/cardpunch";

export async function punchAction(cardId: string, location?: string) {
  const s = await requireAccess("attendance", "w");
  const r = await punchByCard(s.companyId, cardId, location);
  if (r.ok) revalidatePath("/attendance");
  return r;
}
