import { describe, it, expect, afterEach } from "vitest";
import { requireRole, Forbidden, Unauthenticated } from "./guard";
import { setSessionOverride } from "./session";

const user = (role: "admin" | "data_entry") => ({ userId: "u", companyId: "c", role, name: "x" });
afterEach(() => setSessionOverride(undefined));

describe("requireRole", () => {
  it("rejects data_entry for admin-only", async () => {
    setSessionOverride(user("data_entry"));
    await expect(requireRole("admin")).rejects.toBeInstanceOf(Forbidden);
  });
  it("accepts admin", async () => {
    setSessionOverride(user("admin"));
    await expect(requireRole("admin")).resolves.toMatchObject({ role: "admin" });
  });
  it("rejects when logged out", async () => {
    setSessionOverride(null);
    await expect(requireRole("admin", "data_entry")).rejects.toBeInstanceOf(Unauthenticated);
  });
});
