import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createUser, listUsers, changePassword } from "@/app/(app)/hr/users/actions";

let a: string;
beforeAll(async () => { a = await seedCompany(await makeTestDb()); });
afterEach(() => setSessionOverride(undefined));
const s = (role: "admin" | "data_entry") => ({ userId: "00000000-0000-0000-0000-000000000001", companyId: a, role, name: "t" });

describe("users", () => {
  it("data_entry cannot create users", async () => {
    setSessionOverride(s("data_entry"));
    await expect(createUser({ name: "x", email: "x@x.com", password: "12345678", role: "admin" })).rejects.toThrow();
  });
  it("admin creates; duplicate email rejected; short password rejected", async () => {
    setSessionOverride(s("admin"));
    expect((await createUser({ name: "x", email: "X@x.com", password: "12345678", role: "data_entry" })).ok).toBe(true);
    expect((await createUser({ name: "y", email: "x@x.com", password: "12345678", role: "data_entry" })).ok).toBe(false);
    expect((await createUser({ name: "y", email: "y@x.com", password: "123", role: "data_entry" })).ok).toBe(false);
    expect((await listUsers()).length).toBe(1);
  });
});

import { deleteUser, updateUserRole, resetUserPassword, getUser } from "@/app/(app)/hr/users/actions";
import { canAccess, canSeeHref, ROLES } from "@/lib/roles";
import { addExpense } from "@/app/(app)/expenses/actions";

describe("roles and user management", () => {
  const adminS = () => ({ userId: "00000000-0000-0000-0000-0000000000aa", companyId: a, role: "admin" as const, name: "adm" });
  it("permission matrix: monitor reads but never writes; finance writes only finance", () => {
    for (const m of ["recruitment", "hr", "finance", "operations"] as const) { expect(canAccess("monitor", m, "r")).toBe(true); expect(canAccess("monitor", m, "w")).toBe(false); }
    expect(canAccess("finance", "finance", "w")).toBe(true);
    expect(canAccess("finance", "hr", "w")).toBe(false);
    expect(canAccess("field", "dashboard", "r")).toBe(false);
    expect(ROLES.length).toBe(9);
  });
  it("sidebar hides users page from non-admins and finance from hr", () => {
    expect(canSeeHref("finance", "/hr/users")).toBe(false);
    expect(canSeeHref("admin", "/hr/users")).toBe(true);
    expect(canSeeHref("hr", "/expenses")).toBe(false);
    expect(canSeeHref("monitor", "/expenses")).toBe(true);
  });
  it("monitor cannot add an expense", async () => {
    setSessionOverride({ ...adminS(), role: "monitor" as never });
    await expect(addExpense({ projectId: "x", categoryId: "x", amount: "1", date: "2026-01-01" } as never)).rejects.toThrow();
  });
  it("admin creates a finance user, changes role, resets password, then deletes", async () => {
    setSessionOverride(adminS());
    expect((await createUser({ name: "fin", email: "fin@x.com", password: "12345678", role: "finance" })).ok).toBe(true);
    const u = (await listUsers()).find((x) => x.email === "fin@x.com")!;
    expect(u.role).toBe("finance");
    expect((await updateUserRole(u.id, "monitor")).ok).toBe(true);
    expect((await getUser(u.id))!.role).toBe("monitor");
    expect((await updateUserRole(u.id, "field")).ok).toBe(false);
    expect((await resetUserPassword(u.id, "123")).ok).toBe(false);
    expect((await resetUserPassword(u.id, "87654321")).ok).toBe(true);
    expect((await deleteUser(u.id)).ok).toBe(true);
    expect(await getUser(u.id)).toBeNull();
  });
  it("cannot delete yourself or the last active admin; non-admin cannot delete", async () => {
    setSessionOverride(adminS());
    await createUser({ name: "only", email: "only@x.com", password: "12345678", role: "admin" });
    const only = (await listUsers()).find((x) => x.email === "only@x.com")!;
    expect((await deleteUser(adminS().userId)).ok).toBe(false);
    expect((await deleteUser(only.id)).ok).toBe(false);
    expect((await updateUserRole(only.id, "data_entry")).ok).toBe(false);
    setSessionOverride({ ...adminS(), role: "supervisor" as never });
    await expect(deleteUser(only.id)).rejects.toThrow();
  });
});
