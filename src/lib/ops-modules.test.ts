import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createPerson } from "@/app/(app)/people/actions";
import { createProject } from "@/app/(app)/projects/actions";
import { recordAttendance, listAttendance } from "@/app/(app)/attendance/actions";
import { addViolation, deleteViolation, listViolations } from "@/app/(app)/violations/actions";
import { addExpense, totalsByProject } from "@/app/(app)/expenses/actions";
import { issueUniform, returnUniform, listUniforms } from "@/app/(app)/uniforms/actions";
import { taskPhase, taskSpanDays } from "@/lib/expiry";
import { deleteTask, deleteDoneTasks, createTask, completeTask, listTasks, dueTasks, logCommunication, listCommunications } from "@/app/(app)/tasks/actions";
import { addResidency } from "@/app/(app)/residencies/actions";
import { dashboardStats } from "@/app/(app)/dashboard-stats";

let a: string; let b: string; let pa: string; let pb: string; let proj: string;
const s = (companyId: string, role: "admin" | "data_entry" = "admin") => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role, name: "t" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  setSessionOverride(s(a)); pa = (await createPerson({ kind: "guide", fullName: "أ", nationalId: "1" }) as { id: string }).id;
  proj = (await createProject({ name: "P" }) as { id: string }).id;
  setSessionOverride(s(b)); pb = (await createPerson({ kind: "employee", fullName: "ب", nationalId: "2" }) as { id: string }).id;
});
afterEach(() => setSessionOverride(undefined));

describe("attendance", () => {
  it("rejects check-out before check-in, accepts valid", async () => {
    setSessionOverride(s(a));
    const bad = await recordAttendance({ personId: pa, workDate: "2026-12-07", checkIn: "2026-12-07T09:00:00+03:00", checkOut: "2026-12-07T08:00:00+03:00" });
    expect(bad.ok).toBe(false);
    expect((await recordAttendance({ personId: pa, projectId: proj, workDate: "2026-12-07", checkIn: "2026-12-07T09:00:00+03:00", checkOut: "2026-12-07T17:00:00+03:00" })).ok).toBe(true);
    expect((await listAttendance({ date: "2026-12-07" })).length).toBe(1);
    expect((await recordAttendance({ personId: pb, workDate: "2026-12-07", checkIn: "2026-12-07T09:00:00+03:00" })).ok).toBe(false);
  });
});
describe("violations", () => {
  it("rejects negative penalty; data_entry cannot delete", async () => {
    setSessionOverride(s(a));
    expect((await addViolation({ personId: pa, date: "2026-12-01", description: "تأخر", penaltyAmount: "-5" })).ok).toBe(false);
    expect((await addViolation({ personId: pa, date: "2026-12-01", description: "تأخر", penaltyAmount: "50" })).ok).toBe(true);
    const [v] = await listViolations();
    setSessionOverride(s(a, "data_entry"));
    await expect(deleteViolation(v.id)).rejects.toThrow();
  });
});
describe("expenses", () => {
  it("validates and totals by project", async () => {
    setSessionOverride(s(a));
    expect((await addExpense({ projectId: proj, amount: "0", date: "2026-12-01" })).ok).toBe(false);
    expect((await addExpense({ amount: "10", date: "2026-12-01" })).ok).toBe(false);
    expect((await addExpense({ projectId: proj, amount: "100.5", date: "2026-12-01" })).ok).toBe(true);
    expect((await addExpense({ projectId: proj, personId: pa, amount: "50", date: "2026-12-02" })).ok).toBe(true);
    expect(await totalsByProject()).toEqual([{ projectId: proj, total: 150.5 }]);
  });
});
describe("uniforms", () => {
  it("return sets date and a second return is rejected", async () => {
    setSessionOverride(s(a));
    await issueUniform({ personId: pa, item: "قميص", size: "L" });
    const [u] = await listUniforms();
    expect((await returnUniform(u.id)).ok).toBe(true);
    expect((await returnUniform(u.id)).ok).toBe(false);
  });
});
describe("tasks and communications", () => {
  it("validates the time window, assignee and shows phase", async () => {
    setSessionOverride(s(a));
    expect((await createTask({ title: "عكس", startDate: "2026-12-10", dueDate: "2026-12-05" })).ok).toBe(false);
    expect((await createTask({ title: "تاريخ", startDate: "10/12", dueDate: "2026-12-05" })).ok).toBe(false);
    expect((await createTask({ title: "مسؤول", assigneeUserId: "00000000-0000-0000-0000-0000000000ff" })).ok).toBe(false);
    expect((await createTask({ title: "فترة", description: "وصف", startDate: "2026-12-01", dueDate: "2026-12-10" })).ok).toBe(true);
    const t = (await listTasks()).find((x) => x.title === "فترة")!;
    expect(t).toMatchObject({ description: "وصف", startDate: "2026-12-01", dueDate: "2026-12-10" });
    expect(taskSpanDays("2026-12-01", "2026-12-10")).toBe(10);
    expect(taskPhase(t, "2026-12-07")).toEqual({ phase: "active", daysLeft: 3 });
    expect(taskPhase(t, "2026-12-11")).toEqual({ phase: "overdue", daysLeft: -1 });
    expect(taskPhase(t, "2026-11-30").phase).toBe("upcoming");
    expect(taskPhase({ ...t, status: "done" }, "2026-12-30").phase).toBe("done");
    await completeTask(t.id);
  });
  it("deletes only completed tasks of the own company", async () => {
    setSessionOverride(s(a));
    await createTask({ title: "منجزة-ح" }); await createTask({ title: "مفتوحة-ح" });
    const find = async (n: string) => (await listTasks()).find((x) => x.title === n)!;
    const doneId = (await find("منجزة-ح")).id, openId = (await find("مفتوحة-ح")).id;
    await completeTask(doneId);
    expect((await deleteTask(openId)).deleted).toBe(0);
    setSessionOverride(s(b));
    expect((await deleteTask(doneId)).deleted).toBe(0);
    setSessionOverride(s(a));
    expect((await deleteDoneTasks()).deleted).toBeGreaterThanOrEqual(1);
    const left = (await listTasks()).map((x) => x.title);
    expect(left).not.toContain("منجزة-ح"); expect(left).toContain("مفتوحة-ح");
    await completeTask(openId); await deleteDoneTasks();
  });
  it("dueTasks respects reminder date and status", async () => {
    setSessionOverride(s(a));
    await createTask({ title: "اليوم", reminderAt: "2026-12-07" });
    await createTask({ title: "لاحقاً", reminderAt: "2026-12-20" });
    expect((await dueTasks("2026-12-07")).map((t) => t.title)).toEqual(["اليوم"]);
  });
  it("communication records author and rejects foreign person", async () => {
    setSessionOverride(s(a));
    expect((await logCommunication({ personId: pb, note: "x" })).ok).toBe(false);
    await logCommunication({ personId: pa, note: "اتصلت به" });
    expect((await listCommunications())[0].createdBy).toBe("00000000-0000-0000-0000-000000000001");
  });
});
describe("dashboard", () => {
  it("counts only own company", async () => {
    setSessionOverride(s(a));
    await addResidency({ personId: pa, number: "9", expiryDate: "2026-12-10" });
    expect(await dashboardStats("2026-12-07")).toMatchObject({ employees: 0, guides: 1, expiring: 1, expired: 0, openTasks: 2 });
  });
});

import { listAbsent, locationSummary } from "@/app/(app)/attendance/actions";
describe("absent and locations", () => {
  it("absent = active people without a record that day; summary groups by location", async () => {
    setSessionOverride(s(a));
    await createPerson({ kind: "employee", fullName: "غائب", nationalId: "77" });
    const absent = await listAbsent("2026-12-07");
    expect(absent.map((p) => p.fullName)).toEqual(["غائب"]);
    await recordAttendance({ personId: pa, workDate: "2026-12-08", checkIn: "2026-12-08T09:00:00+03:00", location: "منى" });
    expect((await listAbsent("2026-12-08")).map((p) => p.fullName)).toEqual(["غائب"]);
    expect(await locationSummary("2026-12-08")).toEqual([{ location: "منى", count: 1 }]);
  });
});

import { uniformSummary } from "@/app/(app)/uniforms/actions";
describe("uniform report", () => {
  it("groups by item and size with outstanding counts", async () => {
    setSessionOverride(s(a));
    await issueUniform({ personId: pa, item: "قبعة", size: "M" });
    const rows = await uniformSummary();
    const shirt = rows.find((r) => r.item === "قميص" && r.size === "L")!;
    expect(shirt).toMatchObject({ issued: 1, returned: 1, outstanding: 0 });
    expect(rows.find((r) => r.item === "قبعة")).toMatchObject({ issued: 1, returned: 0, outstanding: 1 });
  });
});

import { markPrinted, uniformOfficeReport } from "@/app/(app)/uniforms/actions";
import { buildOfficeReport } from "./uniform-report";
describe("uniform office report", () => {
  it("groups by title and size, counts printed, ignores nothing silently", () => {
    const g = buildOfficeReport([
      { title: "Administrator", size: "M", printed: false }, { title: "Administrator", size: "L", printed: true },
      { title: null, size: "XL", printed: false }, { title: "Administrator", size: "قياس غريب", printed: false },
    ]);
    const admin = g.find((x) => x.title === "Administrator")!;
    expect(admin.rows.length).toBe(8);
    expect(admin.rows.find((r) => r.size === "M")).toMatchObject({ required: 1, printed: 0 });
    expect(admin.rows.find((r) => r.size === "L")).toMatchObject({ required: 1, printed: 1 });
    expect(admin.rows.find((r) => r.size === "OTHER")!.label).toBe("غير محدد");
    expect([admin.required, admin.printed]).toEqual([3, 1]);
    expect(g.find((x) => x.title === "بدون مسمى")!.required).toBe(1);
  });
  it("marks printed once and stays company-scoped", async () => {
    setSessionOverride(s(a));
    await issueUniform({ personId: pa, item: "قميص", size: "M" });
    const u = (await listUniforms()).find((x) => x.item === "قميص")!;
    expect((await markPrinted(u.id)).ok).toBe(true);
    expect((await markPrinted(u.id)).ok).toBe(false);
    const rep = await uniformOfficeReport();
    expect(rep.reduce((t, x) => t + x.printed, 0)).toBe(1);
    setSessionOverride(s(b));
    expect(await uniformOfficeReport()).toEqual([]);
    expect((await markPrinted(u.id)).ok).toBe(false);
  });
});
