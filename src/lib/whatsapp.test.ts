import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { applicants, whatsappLog, partnerCompanies, projects, projectAssignments, people } from "@/db/schema";
import { setSessionOverride } from "./session";
import { fillTemplate, waLink, sendCloud, statusEvent } from "./whatsapp";
import { recentLog, loadWa, saveSetting, autoNotify, composeMessage } from "./wa-notify";
import { saveWaConfig } from "@/app/(app)/recruitment/whatsapp";
import { selectForInterview, setApplicantStatus } from "@/app/(app)/recruitment/actions";

let a: string, id: string;
const sess = (companyId: string) => ({ userId: "u", companyId, role: "admin", name: "t" }) as any;
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A");
  id = (await db.insert(applicants).values({ companyId: a, fullName: "سعد", kind: "employee", phone: "0551234567" }).returning({ id: applicants.id }))[0].id;
  setSessionOverride(sess(a));
});

describe("whatsapp helpers", () => {
  it("fills placeholders and builds a wa.me link", () => {
    expect(fillTemplate("هلا {الاسم} {التاريخ}", { name: "سعد", date: "2026-12-20" })).toBe("هلا سعد 2026-12-20");
    expect(waLink("0551234567", "مرحبا")).toBe("https://wa.me/966551234567?text=" + encodeURIComponent("مرحبا"));
    expect(waLink("123", "x")).toBeNull();
    expect(statusEvent("selected")).toBe("selected");
    expect(statusEvent("hired")).toBe("general");
  });
  it("cloud send: not configured, bad phone, ok, and API error", async () => {
    expect((await sendCloud("0551234567", "x", {})).ok).toBe(false);
    const env = { WHATSAPP_TOKEN: "t", WHATSAPP_PHONE_ID: "p" };
    expect((await sendCloud("abc", "x", env)).ok).toBe(false);
    let called: any;
    const ok = (async (u: any, o: any) => { called = { u, o }; return { ok: true, status: 200 }; }) as any;
    expect((await sendCloud("0551234567", "hi", env, ok)).ok).toBe(true);
    expect(called.u).toContain("/p/messages");
    expect(JSON.parse(called.o.body).to).toBe("966551234567");
    const bad = (async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "bad token" } }) })) as any;
    expect(await sendCloud("0551234567", "hi", env, bad)).toEqual({ ok: false, error: "bad token" });
  });
});

describe("whatsapp settings and auto mode", () => {
  it("defaults to manual and never logs", async () => {
    expect((await loadWa(a)).mode).toBe("manual");
    await autoNotify(a, id, "selected");
    expect(await db.select().from(whatsappLog)).toHaveLength(0);
  });
  it("saves mode and custom text, empty text falls back to default", async () => {
    expect((await saveWaConfig({ mode: "bogus", templates: {} })).ok).toBe(false);
    expect((await saveWaConfig({ mode: "auto", templates: { accepted: "مبروك {الاسم}", rejected: "  " } })).ok).toBe(true);
    const c = await loadWa(a);
    expect(c.mode).toBe("auto");
    expect(c.templates.accepted).toBe("مبروك {الاسم}");
    expect(c.templates.rejected).toContain("نعتذر");
    expect((await composeMessage(a, id, "accepted"))?.body).toBe("مبروك سعد");
  });
  it("auto mode logs a failed send when the API is not configured, without breaking the status change", async () => {
    expect((await selectForInterview(id)).ok).toBe(true);
    const l = await db.select().from(whatsappLog);
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ event: "selected", status: "failed", mode: "auto" });
    expect((await setApplicantStatus(id, "accepted")).ok).toBe(true);
    expect((await db.select().from(whatsappLog)).map((x) => x.event).sort()).toEqual(["accepted", "selected"]);
  });
  it("manual mode does not send on status change", async () => {
    await saveSetting(a, "wa_mode", "manual");
    const id2 = (await db.insert(applicants).values({ companyId: a, fullName: "ب", kind: "employee", phone: "0500000000" }).returning({ id: applicants.id }))[0].id;
    await setApplicantStatus(id2, "rejected");
    expect(await db.select().from(whatsappLog)).toHaveLength(2);
  });
  it("log filters by partner company and by project", async () => {
    const [pc] = await db.insert(partnerCompanies).values({ companyId: a, name: "ش" }).returning({ id: partnerCompanies.id });
    const [pr] = await db.insert(projects).values({ companyId: a, name: "م" }).returning({ id: projects.id });
    const [pe] = await db.insert(people).values({ companyId: a, kind: "employee", fullName: "ج", nationalId: "1" } as any).returning({ id: people.id });
    await db.insert(projectAssignments).values({ companyId: a, projectId: pr.id, personId: pe.id });
    const x = (await db.insert(applicants).values({ companyId: a, fullName: "ف", kind: "employee", phone: "0511111111", partnerCompanyId: pc.id, personId: pe.id }).returning({ id: applicants.id }))[0].id;
    await db.insert(whatsappLog).values({ companyId: a, applicantId: x, phone: "0511111111", event: "general", body: "b", mode: "manual", status: "sent" });
    const all = (await recentLog(a)).length;
    expect((await recentLog(a, { partnerCompanyId: pc.id })).map((r) => r.name)).toEqual(["ف"]);
    expect((await recentLog(a, { projectId: pr.id })).map((r) => r.partnerName)).toEqual(["ش"]);
    expect(await recentLog(a, { projectId: "bad" })).toHaveLength(0);
    expect(all).toBeGreaterThan(1);
  });
});

import { withQuestions as _wq } from "./whatsapp";
describe("withQuestions", () => {
  it("appends a numbered list for interview events only", () => {
    expect(_wq("مرحبا", "appointment", ["أ", "ب"])).toBe("مرحبا\n\nأسئلة المقابلة:\n\u200F1- أ\n\u200F2- ب");
    expect(_wq("مرحبا", "selected", ["أ"])).toContain("1- أ");
    expect(_wq("مرحبا", "accepted", ["أ"])).toBe("مرحبا");
    expect(_wq("مرحبا", "selected", [])).toBe("مرحبا");
  });
});
