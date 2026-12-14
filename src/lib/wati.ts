import { toWhatsappNumber } from "./phone";

type Env = Record<string, string | undefined>;

/** Ready only when the Wati endpoint, token and an approved authentication template are all set. */
export const watiOtpConfigured = (env: Env = process.env) => !!(env.WATI_API_ENDPOINT && env.WATI_API_TOKEN && env.WATI_OTP_TEMPLATE);

export async function sendOtpMessage(phone: string | null | undefined, code: string, env: Env = process.env, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (!watiOtpConfigured(env)) return false;
  const to = toWhatsappNumber(phone);
  if (!to) return false;
  try {
    const base = env.WATI_API_ENDPOINT!.replace(/\/$/, "");
    const token = env.WATI_API_TOKEN!.replace(/^Bearer\s+/i, "");
    const r = await fetchImpl(`${base}/api/v1/sendTemplateMessage?whatsappNumber=${to}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ template_name: env.WATI_OTP_TEMPLATE, broadcast_name: "otp", parameters: [{ name: env.WATI_OTP_PARAM || "1", value: code }] }),
    });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return j?.result !== false && j?.result !== "error";
  } catch { return false; }
}

/** Approval message needs a Wati template approved by WhatsApp, with parameters "name" and "link". */
export const watiAcceptConfigured = (env: Env = process.env) => !!(env.WATI_API_ENDPOINT && env.WATI_API_TOKEN && env.WATI_ACCEPT_TEMPLATE);

export async function sendAcceptMessage(phone: string | null | undefined, name: string, link: string, env: Env = process.env, fetchImpl: typeof fetch = fetch): Promise<{ ok: true } | { ok: false; error: string }> {
  const to = toWhatsappNumber(phone);
  if (!watiAcceptConfigured(env) || !to) return { ok: false, error: "تعذّر الإرسال: تأكد من رقم الجوال وربط Wati" };
  try {
    const r = await fetchImpl(`${env.WATI_API_ENDPOINT!.replace(/\/$/, "")}/api/v1/sendTemplateMessage?whatsappNumber=${to}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.WATI_API_TOKEN!.replace(/^Bearer\s+/i, "")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ template_name: env.WATI_ACCEPT_TEMPLATE, broadcast_name: "accept", parameters: [{ name: "name", value: name }, { name: "link", value: link }] }),
    });
    const j = r.ok ? await r.json().catch(() => null) : null;
    return r.ok && j?.result !== false && j?.result !== "error" ? { ok: true } : { ok: false, error: "رفض Wati الإرسال" };
  } catch { return { ok: false, error: "تعذّر الاتصال بـ Wati" }; }
}

/** Plain follow-up text through Wati (works while the 24h chat window is open, e.g. right after the candidate replies). */
export async function sendSessionText(phone: string | null | undefined, text: string, env: Env = process.env, fetchImpl: typeof fetch = fetch): Promise<{ ok: true } | { ok: false; error: string }> {
  const to = toWhatsappNumber(phone);
  if (!env.WATI_API_ENDPOINT || !env.WATI_API_TOKEN || !to) return { ok: false, error: "تعذّر الإرسال: تأكد من رقم الجوال وربط Wati" };
  try {
    const r = await fetchImpl(`${env.WATI_API_ENDPOINT.replace(/\/$/, "")}/api/v1/sendSessionMessage/${to}?messageText=${encodeURIComponent(text)}`, {
      method: "POST", headers: { Authorization: `Bearer ${env.WATI_API_TOKEN.replace(/^Bearer\s+/i, "")}` },
    });
    const j = r.ok ? await r.json().catch(() => null) : null;
    return r.ok && j?.result !== false && j?.result !== "error" ? { ok: true } : { ok: false, error: "رفض Wati إرسال الأسئلة (نافذة المحادثة مغلقة)" };
  } catch { return { ok: false, error: "تعذّر الاتصال بـ Wati" }; }
}
