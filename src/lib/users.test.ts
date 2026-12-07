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
