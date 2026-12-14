import { toWhatsappNumber } from "./phone";

export type WaEvent = "general" | "selected" | "appointment" | "accepted" | "rejected";
export const WA_EVENTS: { key: WaEvent; label: string; text: string }[] = [
  { key: "general", label: "رسالة عامة", text: "السلام عليكم {الاسم}،\nنتواصل معك بخصوص طلبك للعمل لدينا." },
  { key: "selected", label: "اختيار للمقابلة", text: "السلام عليكم {الاسم}،\nتم قبولك. ادخل الرابط وسجّل برقم هويتك، واحجز موعد المقابلة الشخصية:\n{الرابط}" },
  { key: "appointment", label: "تأكيد موعد المقابلة", text: "السلام عليكم {الاسم}،\nتم تأكيد موعد مقابلتك يوم {التاريخ} الساعة {الوقت}، المكان: {المكان}.\nرابط بطاقتك:\n{الرابط}" },
  { key: "accepted", label: "قبول", text: "السلام عليكم {الاسم}،\nيسعدنا إبلاغك بقبول طلبك. سنتواصل معك لإكمال إجراءات التوظيف." },
  { key: "rejected", label: "رفض", text: "السلام عليكم {الاسم}،\nنشكرك على اهتمامك، ونعتذر عن عدم توفر فرصة مناسبة حالياً. نتمنى لك التوفيق." },
];
export const WA_DEFAULTS = Object.fromEntries(WA_EVENTS.map((e) => [e.key, e.text])) as Record<WaEvent, string>;
export const statusEvent = (status: string): WaEvent => (status === "selected" ? "selected" : status === "accepted" ? "accepted" : status === "rejected" ? "rejected" : "general");

/** Interview messages carry the interview questions as a numbered list. */
export function withQuestions(body: string, event: WaEvent, questions: string[]): string {
  if ((event !== "selected" && event !== "appointment") || !questions.length) return body;
  return `${body}\n\nأسئلة المقابلة:\n${questions.map((q, i) => `\u200F${i + 1}- ${q}`).join("\n")}`;
}
export type WaVars = { name?: string; date?: string; time?: string; place?: string; link?: string };
export function fillTemplate(text: string, v: WaVars): string {
  return text.replaceAll("{الاسم}", v.name ?? "").replaceAll("{التاريخ}", v.date ?? "").replaceAll("{الوقت}", v.time ?? "")
    .replaceAll("{المكان}", v.place ?? "").replaceAll("{الرابط}", v.link ?? "").trim();
}
export function waLink(phone: string | null | undefined, body: string): string | null {
  const n = toWhatsappNumber(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(body)}` : null;
}
export function cloudConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID);
}
/** Sends a plain text message through the Meta WhatsApp Cloud API. */
export async function sendCloud(phone: string | null | undefined, body: string, env: Record<string, string | undefined> = process.env, fetchImpl: typeof fetch = fetch): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!cloudConfigured(env)) return { ok: false, error: "ربط واتساب غير مضبوط" };
  const to = toWhatsappNumber(phone);
  if (!to) return { ok: false, error: "رقم الجوال غير صالح" };
  try {
    const r = await fetchImpl(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
    });
    if (r.ok) return { ok: true };
    let msg = `HTTP ${r.status}`;
    try { const j = await r.json(); if (j?.error?.message) msg = String(j.error.message).slice(0, 300); } catch {}
    return { ok: false, error: msg };
  } catch { return { ok: false, error: "تعذّر الاتصال بواتساب" }; }
}
