"use server";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/guard";
import { DELETABLE, deleteOwned, isDeletableKind } from "@/lib/deletable";

/** One endpoint for every "حذف" button: the kind is whitelisted and the caller needs write access to its module. */
export async function deleteRecord(kind: string, id: string) {
  if (!isDeletableKind(kind)) return { ok: false as const, error: "غير مدعوم" };
  const s = await requireAccess(DELETABLE[kind].module, "w");
  const n = await deleteOwned(kind, s.companyId, [id]);
  revalidatePath("/", "layout");
  return n ? { ok: true as const } : { ok: false as const, error: "غير موجود" };
}
export async function deleteRecordForm(kind: string, id: string) { await deleteRecord(kind, id); }
