import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { messages, people, whatsappLog } from "@/db/schema";
import { cloudConfigured, sendCloud } from "./whatsapp";
import { sendSessionText } from "./wati";

type Env = Record<string, string | undefined>;
export type Sender = (phone: string | null, body: string) => Promise<{ ok: true } | { ok: false; error: string }>;

/** True when messages can go out from the server (Meta Cloud API, or Wati session messages). */
export const broadcastConfigured = (env: Env = process.env) => cloudConfigured(env) || !!(env.WATI_API_ENDPOINT && env.WATI_API_TOKEN);

const defaultSender = (env: Env): Sender => (phone, body) => cloudConfigured(env) ? sendCloud(phone, body, env) : sendSessionText(phone, body, env);

/** Sends a saved message to every recipient in one go, 5 at a time, and logs each result. Never throws. */
export async function broadcastMessage(companyId: string, messageId: string, send: Sender = defaultSender(process.env)) {
  const [m] = await db.select().from(messages).where(and(eq(messages.id, messageId), eq(messages.companyId, companyId)));
  if (!m) return { ok: false as const, error: "الرسالة غير موجودة" };
  const ps = await db.select({ id: people.id, fullName: people.fullName, phone: people.phone }).from(people).where(eq(people.companyId, companyId));
  const byId = new Map(ps.map((p) => [p.id, p]));
  const targets = m.recipientIds.flatMap((id) => byId.get(id) ?? []);
  let sent = 0; const failed: { name: string; error: string }[] = [];
  for (let i = 0; i < targets.length; i += 5) {
    await Promise.all(targets.slice(i, i + 5).map(async (p) => {
      let r: Awaited<ReturnType<Sender>>;
      try { r = await send(p.phone, m.body); } catch { r = { ok: false, error: "حدث خطأ أثناء الإرسال" }; }
      if (r.ok) sent++; else failed.push({ name: p.fullName, error: r.error });
      await db.insert(whatsappLog).values({ companyId, phone: p.phone, event: "broadcast", body: m.body, mode: "auto", status: r.ok ? "sent" : "failed", error: r.ok ? null : r.error }).catch(() => {});
    }));
  }
  return { ok: true as const, total: targets.length, sent, failed };
}
