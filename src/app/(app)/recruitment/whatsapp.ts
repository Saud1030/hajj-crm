"use server";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/guard";
import { loadWa, saveSetting, sendNow, recentLog, interviewQuestionTexts } from "@/lib/wa-notify";
import { WA_EVENTS, cloudConfigured, statusEvent } from "@/lib/whatsapp";
import { db } from "@/db";
import { applicants, whatsappLog } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import type { FormState } from "@/components/ActionForm";

export async function getWaConfig() {
  const s = await requireAccess("recruitment", "r");
  return { ...(await loadWa(s.companyId)), configured: cloudConfigured(), questions: await interviewQuestionTexts(s.companyId) };
}
export async function getWaLog(f: { partnerCompanyId?: string; projectId?: string } = {}) {
  const s = await requireAccess("recruitment", "r");
  return recentLog(s.companyId, f);
}
export async function saveWaConfig(i: { mode: string; templates: Record<string, string> }) {
  const s = await requireAccess("recruitment", "w");
  if (i.mode !== "auto" && i.mode !== "manual") return { ok: false as const, error: "الوضع غير صحيح" };
  await saveSetting(s.companyId, "wa_mode", i.mode);
  for (const e of WA_EVENTS) {
    const t = (i.templates[e.key] ?? "").trim();
    if (t.length > 1500) return { ok: false as const, error: "الرسالة طويلة" };
    await saveSetting(s.companyId, `wa_tpl_${e.key}`, t || e.text);
  }
  return { ok: true as const };
}
export async function saveWaConfigAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await saveWaConfig({ mode: String(fd.get("mode") ?? ""), templates: Object.fromEntries(WA_EVENTS.map((e) => [e.key, String(fd.get(`tpl_${e.key}`) ?? "")])) });
  if (r.ok) revalidatePath("/recruitment/whatsapp");
  return r;
}
/** Staff-triggered send through the API for the applicant's current stage. */
export async function sendWaNow(applicantId: string) {
  const s = await requireAccess("recruitment", "w");
  const [a] = await db.select({ status: applicants.status }).from(applicants).where(and(eq(applicants.id, applicantId), eq(applicants.companyId, s.companyId)));
  if (!a) return { ok: false as const, error: "المتقدم غير موجود" };
  const r = await sendNow(s.companyId, applicantId, statusEvent(a.status));
  revalidatePath("/recruitment/whatsapp");
  return r;
}
export async function sendWaForm(applicantId: string) { await sendWaNow(applicantId); }

export async function deleteWaLogForm(id: string) {
  const s = await requireAccess("recruitment", "w");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await db.delete(whatsappLog).where(and(eq(whatsappLog.id, id), eq(whatsappLog.companyId, s.companyId)));
  revalidatePath("/recruitment/whatsapp");
}
