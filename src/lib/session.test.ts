import { describe, it, expect, vi, afterEach } from "vitest";
import { signSession } from "./session";

afterEach(() => vi.unstubAllEnvs());
const u = { userId: "u", companyId: "c", role: "admin" as const, name: "x" };

describe("session secret", () => {
  it("refuses to sign in production without SESSION_SECRET", async () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("SESSION_SECRET", "");
    await expect(signSession(u)).rejects.toThrow(/SESSION_SECRET/);
  });
  it("signs in production with a secret", async () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    await expect(signSession(u)).resolves.toBeTypeOf("string");
  });
});
