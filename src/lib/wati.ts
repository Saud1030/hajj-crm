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
