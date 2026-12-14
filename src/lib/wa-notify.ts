import { and, asc, eq, desc, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { applicants, interviewAppointments, interviewQuestions, interviewSlots, settings, whatsappLog, partnerCompanies, projectAssignments } from "@/db/schema";
import { fmt12 } from "./time12";
import { sendAcceptMessage, sendSessionText, watiAcceptConfigured } from "./wati";
import { WA_DEFAULTS, WA_EVENTS, fillTemplate, withQuestions, sendCloud, type WaEvent } from "./whatsapp";

export type WaMode = "auto" | "manual";
export async function loadWa(companyId: string) {
  const rows = await db.select().from(settings).where(eq(settings.companyId, companyId));
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const templates = Object.fromEntries(WA_EVENTS.map((e) => [e.key, get(`wa_tpl_${e.key}`) || WA_DEFAULTS[e.key]])) as Record<WaEvent, string>;
  return { mode: (get("wa_mode") === "auto" ? "auto" : "manual") as WaMode, templates };
}
export async function saveSetting(companyId: string, key: string, value: string) {
  await db.insert(settings).values({ companyId, key, value }).onConflictDoUpdate({ target: [settings.companyId, settings.key], set: { value } });
}
async function varsFor(companyId: string, applicantId: string) {
  const [a] = await db.select().from(applicants).where(and(eq(applicants.id, applicantId), eq(applicants.companyId, companyId)));
  if (!a) return null;
  const [ap] = await db.select({ date: interviewSlots.date, time: interviewSlots.startTime, place: interviewSlots.location }).from(interviewAppointments)
    .innerJoin(interviewSlots, eq(interviewSlots.id, interviewAppointments.slotId))
    .where(and(eq(interviewAppointments.applicantId, applicantId), eq(interviewAppointments.status, "scheduled")));
  const base = (process.env.APP_URL || "https://hajj-crm.vercel.app").replace(/\/$/, "");
  return { a, vars: { name: a.fullName, date: ap?.date, time: ap?.time ? fmt12(ap.time) : undefined, place: ap?.place ?? "", link: `${base}/card/${a.id}` } };
}
export async function interviewQuestionTexts(companyId: string) {
  return (await db.select({ q: interviewQuestions.question }).from(interviewQuestions).where(eq(interviewQuestions.companyId, companyId)).orderBy(asc(interviewQuestions.createdAt), asc(interviewQuestions.question))).map((x) => x.q);
}
export async function composeMessage(companyId: string, applicantId: string, event: WaEvent) {
  const [cfg, v] = await Promise.all([loadWa(companyId), varsFor(companyId, applicantId)]);
  if (!v) return null;
  return { phone: v.a.phone, body: withQuestions(fillTemplate(cfg.templates[event], v.vars), event, await interviewQuestionTexts(companyId)) };
}
/** Sends through the Cloud API and records the result; never throws. */
export async function sendNow(companyId: string, applicantId: string, event: WaEvent) {
  try {
    const m = await composeMessage(companyId, applicantId, event);
    if (!m) return { ok: false as const, error: "المتقدم غير موجود" };
    const v = event === "selected" && watiAcceptConfigured() ? await varsFor(companyId, applicantId) : null;
    const r = v ? await sendAcceptMessage(m.phone, v.vars.name, v.vars.link) : await sendCloud(m.phone, m.body);
    await db.insert(whatsappLog).values({ companyId, applicantId, phone: m.phone, event, body: m.body, mode: "auto", status: r.ok ? "sent" : "failed", error: r.ok ? null : r.error });
    // The approved Wati template cannot hold a changing question list, so the questions follow as their own message.
    if (v && r.ok) {
      const qs = await interviewQuestionTexts(companyId);
      if (qs.length) {
        const text = withQuestions("", "selected", qs).trim();
        const q = await sendSessionText(m.phone, text);
        await db.insert(whatsappLog).values({ companyId, applicantId, phone: m.phone, event, body: text, mode: "auto", status: q.ok ? "sent" : "failed", error: q.ok ? null : q.error });
      }
    }
    return r;
  } catch { return { ok: false as const, error: "حدث خطأ أثناء الإرسال" }; }
}
/** Called after status changes: sends only when the company chose automatic mode. */
export async function autoNotify(companyId: string, applicantId: string, event: WaEvent) {
  try { if ((event === "selected" && watiAcceptConfigured()) || (await loadWa(companyId)).mode === "auto") await sendNow(companyId, applicantId, event); } catch {}
}
const UUID = /^[0-9a-f-]{36}$/i;
/** Recent messages, optionally limited to applicants of one partner company and/or assigned to one project. */
export async function recentLog(companyId: string, f: { partnerCompanyId?: string; projectId?: string } = {}, limit = 50) {
  const conds = [eq(whatsappLog.companyId, companyId)];
  if (f.partnerCompanyId) conds.push(UUID.test(f.partnerCompanyId) ? eq(applicants.partnerCompanyId, f.partnerCompanyId) : sql`false`);
  if (f.projectId) conds.push(UUID.test(f.projectId)
    ? inArray(applicants.personId, db.select({ id: projectAssignments.personId }).from(projectAssignments).where(and(eq(projectAssignments.projectId, f.projectId), eq(projectAssignments.companyId, companyId))))
    : sql`false`);
  return db.select({ id: whatsappLog.id, createdAt: whatsappLog.createdAt, phone: whatsappLog.phone, event: whatsappLog.event, mode: whatsappLog.mode, status: whatsappLog.status, error: whatsappLog.error,
    name: applicants.fullName, partnerName: partnerCompanies.name })
    .from(whatsappLog).leftJoin(applicants, eq(applicants.id, whatsappLog.applicantId)).leftJoin(partnerCompanies, eq(partnerCompanies.id, applicants.partnerCompanyId))
    .where(and(...conds)).orderBy(desc(whatsappLog.createdAt)).limit(limit);
}
