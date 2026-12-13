"use server";
import { revalidatePath } from "next/cache";
import { selfBook } from "@/lib/selfbook";
import type { FormState } from "@/components/ActionForm";

export async function selfBookAction(applicantId: string, _p: FormState, fd: FormData): Promise<FormState> {
  const r = await selfBook(applicantId, String(fd.get("slotId") ?? ""), String(fd.get("last4") ?? ""));
  if (r.ok) revalidatePath(`/card/${applicantId}`);
  return r;
}
