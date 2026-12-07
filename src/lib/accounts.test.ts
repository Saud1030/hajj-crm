import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { submitAccountRequest } from "./accounts";
import { listRequests, approveRequest, rejectRequest } from "@/app/(app)/hr/requests/actions";
import { listUsers } from "@/app/(app)/hr/users/actions";
import { loginAction } from "@/app/login/actions";
import { verifyPassword } from "./password";
import { db } from "@/db";
import { users } from "@/db/schema";

let a: string;
beforeAll(async () => { a = await seedCompany(await makeTestDb()); });
afterEach(() => setSessionOverride(undefined));
const s = (role: "admin" | "data_entry") => ({ userId: "00000000-0000-0000-0000-000000000001", companyId: a, role, name: "t" });
const req = (e: string) => ({ name: "طالب", email: e, password: "12345678" });

describe("account requests", () => {
  it("validates, blocks duplicates, and creates no user until approved", async () => {
    expect((await submitAccountRequest({ ...req("a@x.com"), name: " " })).ok).toBe(false);
    expect((await submitAccountRequest({ ...req("bad") })).ok).toBe(false);
    expect((await submitAccountRequest({ ...req("a@x.com"), password: "123" })).ok).toBe(false);
    expect((await submitAccountRequest(req("A@x.com"))).ok).toBe(true);
    expect((await submitAccountRequest(req("a@x.com"))).ok).toBe(false);
    expect((await db.select().from(users)).length).toBe(0);
  });
  it("login says pending for a correct password and generic error otherwise", async () => {
    const fd = (pw: string) => { const f = new FormData(); f.set("email", "a@x.com"); f.set("password", pw); return f; };
    expect(await loginAction(null, fd("12345678"))).toEqual({ ok: false, error: "طلبك بانتظار موافقة المدير" });
    expect(await loginAction(null, fd("wrongwrong"))).toEqual({ ok: false, error: "البريد أو كلمة المرور غير صحيحة" });
  });
  it("only admins list/approve; approval creates the user with the chosen role and the same password", async () => {
    setSessionOverride(s("data_entry"));
    await expect(listRequests()).rejects.toThrow();
    setSessionOverride(s("admin"));
    const [r] = await listRequests();
    expect((await approveRequest(r.id, "field")).ok).toBe(false);
    expect((await approveRequest(r.id, "data_entry")).ok).toBe(true);
    expect((await approveRequest(r.id, "data_entry")).ok).toBe(false);
    const [u] = await db.select().from(users);
    expect(u).toMatchObject({ email: "a@x.com", role: "data_entry", active: true, companyId: a });
    expect(await verifyPassword("12345678", u.passwordHash)).toBe(true);
    expect((await listUsers()).length).toBe(1);
    expect((await submitAccountRequest(req("a@x.com"))).ok).toBe(false);
  });
  it("rejected requests never create users and can be resubmitted", async () => {
    expect((await submitAccountRequest(req("b@x.com"))).ok).toBe(true);
    setSessionOverride(s("admin"));
    const r = (await listRequests()).find((x) => x.email === "b@x.com")!;
    await rejectRequest(r.id);
    expect((await approveRequest(r.id, "data_entry")).ok).toBe(false);
    expect((await db.select().from(users)).length).toBe(1);
    expect((await submitAccountRequest(req("b@x.com"))).ok).toBe(true);
  });
});
