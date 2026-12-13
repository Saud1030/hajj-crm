import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { overall } from "./evalscore";
import { db } from "@/db";
import { people } from "@/db/schema";
import { addEvaluation, listEvaluations, ratingSummary, companyAverage, deleteEvaluation } from "@/app/(app)/evaluations/actions";

let a: string, b: string, p1: string, pB: string;
const s = (companyId: string, role = "admin") => ({ userId: "00000000-0000-0000-0000-0000000000e1", companyId, role: role as never, name: "المدير" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  [{ id: p1 }] = await db.insert(people).values({ companyId: a, kind: "employee", fullName: "موظف", nationalId: "1000000011" }).returning({ id: people.id });
  [{ id: pB }] = await db.insert(people).values({ companyId: b, kind: "employee", fullName: "غريب", nationalId: "1000000012" }).returning({ id: people.id });
});
afterEach(() => setSessionOverride(undefined));
const ev = (personId: string, n: number) => ({ personId, date: "2026-12-13", commitment: n, performance: n, teamwork: n, behavior: n });

describe("management evaluations", () => {
  it("averages the four criteria", () => { expect(overall({ commitment: 5, performance: 4, teamwork: 4, behavior: 3 })).toBe(4); });
  it("admin adds ratings; summary and company average are computed", async () => {
    setSessionOverride(s(a));
    expect((await addEvaluation({ ...ev(p1, 5), notes: "ممتاز" })).ok).toBe(true);
    expect((await addEvaluation(ev(p1, 3))).ok).toBe(true);
    const rows = await listEvaluations(p1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ evaluatorName: "المدير", personName: "موظف" });
    expect(await ratingSummary()).toEqual([{ personId: p1, name: "موظف", avg: 4, count: 2 }]);
    expect(await companyAverage()).toEqual({ count: 2, avg: 4 });
  });
  it("validates scores and person ownership", async () => {
    setSessionOverride(s(a));
    expect((await addEvaluation(ev(p1, 6))).ok).toBe(false);
    expect((await addEvaluation(ev(p1, 0))).ok).toBe(false);
    expect((await addEvaluation({ ...ev(p1, 3), date: "" })).ok).toBe(false);
    expect((await addEvaluation(ev(pB, 3))).ok).toBe(false);
  });
  it("monitor and finance cannot rate; monitor can read; other company sees nothing; only admin deletes", async () => {
    setSessionOverride(s(a, "monitor"));
    await expect(addEvaluation(ev(p1, 4))).rejects.toThrow();
    expect((await listEvaluations()).length).toBe(2);
    setSessionOverride(s(a, "finance")); await expect(addEvaluation(ev(p1, 4))).rejects.toThrow();
    setSessionOverride(s(b)); expect(await listEvaluations()).toHaveLength(0);
    setSessionOverride(s(a, "hr")); await expect(deleteEvaluation((await listEvaluations())[0].id)).rejects.toThrow();
    setSessionOverride(s(a)); const id = (await listEvaluations())[0].id; await deleteEvaluation(id);
    expect(await listEvaluations()).toHaveLength(1);
  });
});
