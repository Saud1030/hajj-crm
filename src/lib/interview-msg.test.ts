import { describe, it, expect, beforeAll } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { db } from "@/db";
import { applicants, interviewQuestions } from "@/db/schema";
import { composeMessage } from "./wa-notify";
import { addQuestion, listQuestions, deleteQuestion } from "@/app/(app)/recruitment/hiring";

let c: string, ap: string;
beforeAll(async () => {
  const d = await makeTestDb(); c = await seedCompany(d, "A");
  setSessionOverride({ userId: "00000000-0000-0000-0000-000000000001", companyId: c, role: "admin", name: "t" } as any);
  ap = (await db.insert(applicants).values({ companyId: c, fullName: "خالد", kind: "employee", phone: "0551234567" }).returning({ id: applicants.id }))[0].id;
});
describe("interview questions in messages", () => {
  it("are appended to interview messages only, and disappear when deleted", async () => {
    await addQuestion("عرّف بنفسك"); await addQuestion("كم خبرتك؟");
    const m = (await composeMessage(c, ap, "appointment"))!;
    expect(m.body).toContain("أسئلة المقابلة:");
    expect(m.body).toContain("عرّف بنفسك");
    expect((await composeMessage(c, ap, "accepted"))!.body).not.toContain("أسئلة المقابلة");
    for (const q of await listQuestions()) await deleteQuestion(q.id);
    expect(await listQuestions()).toHaveLength(0);
    expect((await composeMessage(c, ap, "appointment"))!.body).not.toContain("أسئلة المقابلة");
  });
  it("keeps the order the questions were written in, not alphabetical", async () => {
    await addQuestion("ي أولاً"); await new Promise((r) => setTimeout(r, 5)); await addQuestion("أ ثانياً");
    expect((await listQuestions()).map((q) => q.question)).toEqual(["ي أولاً", "أ ثانياً"]);
    const body = (await composeMessage(c, ap, "selected"))!.body;
    expect(body.indexOf("ي أولاً")).toBeLessThan(body.indexOf("أ ثانياً"));
    for (const q of await listQuestions()) await deleteQuestion(q.id);
  });
});
