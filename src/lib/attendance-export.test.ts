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
    expect(day[0].slice(1)).toEqual(["2026-12-10", "أحمد", "", "منى", "08:00", "16:30", 8.5]);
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
