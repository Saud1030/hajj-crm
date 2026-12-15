import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { canAccess, canSeeHref, normalizeRoles, rolesOf, hasRole } from "@/lib/roles";
import { createUser, listUsers, updateUserRoles } from "@/app/(app)/hr/users/actions";
import { requireAccess } from "@/lib/guard";

let a: string;
beforeAll(async () => { a = await seedCompany(await makeTestDb()); });
afterEach(() => setSessionOverride(undefined));
const admin = () => ({ userId: "00000000-0000-0000-0000-0000000000aa", companyId: a, role: "admin" as const, name: "adm" });

describe("several roles per user", () => {
  it("access is the union of all roles", () => {
    expect(canAccess(["finance", "recruiter"], "finance", "w")).toBe(true);
    expect(canAccess(["finance", "recruiter"], "recruitment", "w")).toBe(true);
    expect(canAccess(["finance", "recruiter"], "uniforms", "w")).toBe(false);
    expect(canSeeHref(["finance", "recruiter"], "/expenses")).toBe(true);
    expect(canSeeHref(["finance", "recruiter"], "/recruitment")).toBe(true);
    expect(canSeeHref(["finance", "recruiter"], "/hr/users")).toBe(false);
    expect(canSeeHref(["hr", "admin"], "/hr/users")).toBe(true);
  });
  it("normalizes: admin first, field only alone, no empty or unknown", () => {
    expect(normalizeRoles(["hr", "admin", "hr"])).toEqual({ ok: true, roles: ["admin", "hr"] });
    expect(normalizeRoles(["field", "hr"]).ok).toBe(false);
    expect(normalizeRoles([]).ok).toBe(false);
    expect(normalizeRoles(["nope"]).ok).toBe(false);
    expect(rolesOf({ role: "hr" })).toEqual(["hr"]);
    expect(hasRole({ role: "hr", roles: ["hr", "admin"] }, "admin")).toBe(true);
  });
  it("create and change roles are stored and the session guard uses all of them", async () => {
    setSessionOverride(admin());
    expect((await createUser({ name: "m", email: "m@x.com", password: "12345678", roles: ["finance", "recruiter"] })).ok).toBe(true);
    const u = (await listUsers()).find((x) => x.email === "m@x.com")!;
    expect(u.role).toBe("finance"); expect(u.extraRoles).toEqual(["recruiter"]);
    setSessionOverride({ userId: u.id, companyId: a, role: "finance", roles: ["finance", "recruiter"], name: "m" });
    await expect(requireAccess("recruitment", "w")).resolves.toBeTruthy();
    await expect(requireAccess("uniforms", "w")).rejects.toThrow();
    setSessionOverride(admin());
    expect((await updateUserRoles(u.id, ["hr", "operations"])).ok).toBe(true);
    const v = (await listUsers()).find((x) => x.id === u.id)!;
    expect([v.role, ...v.extraRoles]).toEqual(["hr", "operations"]);
    expect((await updateUserRoles(u.id, ["field", "hr"])).ok).toBe(false);
  });
});
