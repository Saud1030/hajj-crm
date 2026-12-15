import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { people, projects, projectAssignments, whatsappLog } from "@/db/schema";
import { sendMessage } from "@/app/(app)/messages/actions";
import { broadcastMessage, broadcastConfigured } from "@/lib/broadcast";
import { eq } from "drizzle-orm";

let a: string, b: string, p1: string, p2: string, other: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-0000000000f1", companyId, role: "admin" as never, name: "م" });
const person = async (c: string, kind: "employee" | "guide", name: string, nid: string, phone: string | null) =>
  (await db.insert(people).values({ companyId: c, kind, fullName: name, nationalId: nid, phone }).returning({ id: people.id }))[0].id;
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  p1 = (await db.insert(projects).values({ companyId: a, name: "منى" }).returning())[0].id;
  p2 = (await db.insert(projects).values({ companyId: a, name: "عرفات" }).returning())[0].id;
  other = (await db.insert(projects).values({ companyId: b, name: "غريب" }).returning())[0].id;
  const e1 = await person(a, "employee", "أحمد", "1", "0501111111");
  const g1 = await person(a, "guide", "خالد", "2", "0502222222");
  const e2 = await person(a, "employee", "سعد", "3", null);
  await db.insert(projectAssignments).values([{ companyId: a, projectId: p1, personId: e1 }, { companyId: a, projectId: p1, personId: g1 }, { companyId: a, projectId: p2, personId: e2 }]);
});
afterEach(() => setSessionOverride(undefined));

describe("bulk message by project", () => {
  it("limits recipients to the project, and to employees or guides when chosen", async () => {
    setSessionOverride(s(a));
    const all = await sendMessage({ audience: "all", body: "x" }); expect(all.ok && all.count).toBe(3);
    const proj = await sendMessage({ audience: "all", projectId: p1, body: "x" }); expect(proj.ok && proj.count).toBe(2);
    const guides = await sendMessage({ audience: "guide", projectId: p1, body: "x" }); expect(guides.ok && guides.count).toBe(1);
    expect((await sendMessage({ audience: "all", projectId: other, body: "x" })).ok).toBe(false);
    expect((await sendMessage({ audience: "all", projectId: "bad", body: "x" })).ok).toBe(false);
  });
  it("broadcast sends to everyone with a phone, counts failures and logs each", async () => {
    setSessionOverride(s(a));
    const m = await sendMessage({ audience: "all", body: "مرحبا" }); if (!m.ok) throw new Error();
    const sent: string[] = [];
    const r = await broadcastMessage(a, m.id, async (phone, body) => { if (!phone) return { ok: false, error: "رقم غير صالح" }; sent.push(`${phone}|${body}`); return { ok: true }; });
    expect(r).toMatchObject({ ok: true, total: 3, sent: 2 });
    if (r.ok) expect(r.failed).toEqual([{ name: "سعد", error: "رقم غير صالح" }]);
    expect(sent.sort()).toEqual(["0501111111|مرحبا", "0502222222|مرحبا"]);
    expect((await db.select().from(whatsappLog).where(eq(whatsappLog.event, "broadcast"))).length).toBe(3);
  });
  it("cannot broadcast another company's message; configured check", async () => {
    setSessionOverride(s(a));
    const m = await sendMessage({ audience: "all", body: "x" }); if (!m.ok) throw new Error();
    expect((await broadcastMessage(b, m.id, async () => ({ ok: true }))).ok).toBe(false);
    expect(broadcastConfigured({})).toBe(false);
    expect(broadcastConfigured({ WATI_API_ENDPOINT: "https://x", WATI_API_TOKEN: "t" })).toBe(true);
  });
});
