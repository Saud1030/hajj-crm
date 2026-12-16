import { describe, it, expect, beforeAll, afterEach } from "vitest";
import ExcelJS from "exceljs";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { people, attendance } from "@/db/schema";
import { exportAttendanceXlsx } from "@/app/(app)/attendance/actions";

let a: string, b: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-0000000000a9", companyId, role: "admin" as never, name: "م" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  const [p] = await db.insert(people).values({ companyId: a, kind: "employee", fullName: "أحمد", nationalId: "1" }).returning();
  const [q] = await db.insert(people).values({ companyId: b, kind: "employee", fullName: "غريب", nationalId: "2" }).returning();
  await db.insert(attendance).values([
    { companyId: a, personId: p.id, workDate: "2026-12-10", checkIn: new Date("2026-12-10T05:00:00Z"), checkOut: new Date("2026-12-10T13:30:00Z"), location: "منى" },
    { companyId: a, personId: p.id, workDate: "2026-12-11", checkIn: new Date("2026-12-11T05:00:00Z") },
    { companyId: a, personId: p.id, workDate: "2026-12-14", checkIn: new Date("2026-12-14T05:00:00Z") },
    { companyId: b, personId: q.id, workDate: "2026-12-10", checkIn: new Date("2026-12-10T05:00:00Z") },
  ]);
});
afterEach(() => setSessionOverride(undefined));
const read = async (buf: Buffer) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf as never); const ws = wb.getWorksheet("الحضور")!; return ws.getSheetValues().slice(2) as unknown[][]; };

describe("attendance excel export", () => {
  it("one day, a range, only this company, with hours", async () => {
    setSessionOverride(s(a));
    const day = await read(await exportAttendanceXlsx({ from: "2026-12-10" }));
    expect(day).toHaveLength(1);
    expect(day[0].slice(1)).toEqual(["2026-12-10", "أحمد", "", "منى", "08:00", "16:30", 8.5, ""]);
    const range = await read(await exportAttendanceXlsx({ from: "2026-12-10", to: "2026-12-11" }));
    expect(range.map((r) => r[1])).toEqual(["2026-12-10", "2026-12-11"]);
    expect(range.some((r) => r[2] === "غريب")).toBe(false);
  });
  it("rejects bad or reversed dates and needs a session", async () => {
    setSessionOverride(s(a));
    await expect(exportAttendanceXlsx({ from: "x" })).rejects.toThrow();
    await expect(exportAttendanceXlsx({ from: "2026-12-11", to: "2026-12-10" })).rejects.toThrow();
    setSessionOverride(null);
    await expect(exportAttendanceXlsx({ from: "2026-12-10" })).rejects.toThrow();
  });
});

import { lateMinutes, lastThreeDays, saveAttendanceRules, loadAttendanceRules } from "@/lib/lateness";
describe("lateness", () => {
  const rules = { start: "08:00", graceMin: 10 };
  it("red only after start plus grace, measured in Riyadh time", () => {
    expect(lateMinutes(new Date("2026-12-10T05:00:00Z"), rules)).toBe(0); // 08:00
    expect(lateMinutes(new Date("2026-12-10T05:10:00Z"), rules)).toBe(0); // 08:10 within grace
    expect(lateMinutes(new Date("2026-12-10T05:25:00Z"), rules)).toBe(25); // 08:25
    expect(lateMinutes(new Date("2026-12-10T04:30:00Z"), rules)).toBe(0); // early
    expect(lateMinutes(null, rules)).toBe(0);
  });
  it("last three days incl. month change; rules saved per company with default", async () => {
    expect(lastThreeDays("2026-12-01")).toEqual(["2026-12-01", "2026-11-30", "2026-11-29"]);
    expect(await loadAttendanceRules(a)).toEqual({ start: "08:00", graceMin: 0 });
    expect((await saveAttendanceRules(a, { start: "07:30", graceMin: 15 })).ok).toBe(true);
    expect(await loadAttendanceRules(a)).toEqual({ start: "07:30", graceMin: 15 });
    expect(await loadAttendanceRules(b)).toEqual({ start: "08:00", graceMin: 0 });
    expect((await saveAttendanceRules(a, { start: "25:00", graceMin: 0 })).ok).toBe(false);
    expect((await saveAttendanceRules(a, { start: "08:00", graceMin: -1 })).ok).toBe(false);
  });
});

import { loadProjectRules, saveProjectRules, rulesFor } from "@/lib/lateness";
import { projects } from "@/db/schema";
describe("per-project work start", () => {
  it("project time overrides the company default, clears back, stays inside its company", async () => {
    const [p] = await db.insert(projects).values({ companyId: a, name: "عرفات" }).returning();
    const base = { start: "08:00", graceMin: 5 };
    expect(rulesFor(base, await loadProjectRules(a, base), p.id)).toEqual(base);
    expect((await saveProjectRules(a, p.id, { start: "06:30", graceMin: 0 })).ok).toBe(true);
    const by = await loadProjectRules(a, base);
    expect(rulesFor(base, by, p.id)).toEqual({ start: "06:30", graceMin: 0 });
    expect(lateMinutes(new Date("2026-12-10T03:45:00Z"), rulesFor(base, by, p.id))).toBe(15); // 06:45 vs 06:30
    expect(rulesFor(base, by, null)).toEqual(base);
    expect(await loadProjectRules(b, base)).toEqual({});
    expect((await saveProjectRules(a, p.id, { start: "99:99", graceMin: 0 })).ok).toBe(false);
    expect((await saveProjectRules(a, "bad", null)).ok).toBe(false);
    await saveProjectRules(a, p.id, null);
    expect(await loadProjectRules(a, base)).toEqual({});
  });
});
