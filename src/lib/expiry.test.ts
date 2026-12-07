import { describe, it, expect } from "vitest";
import { expiryStatus, todayInRiyadh } from "./expiry";

describe("expiryStatus", () => {
  const today = "2026-12-07";
  it("today is expiring", () => expect(expiryStatus("2026-12-07", today)).toBe("expiring"));
  it("exactly 30 days is expiring", () => expect(expiryStatus("2027-01-06", today)).toBe("expiring"));
  it("31 days is valid", () => expect(expiryStatus("2027-01-07", today)).toBe("valid"));
  it("yesterday is expired", () => expect(expiryStatus("2026-12-06", today)).toBe("expired"));
});
describe("todayInRiyadh", () => {
  it("uses UTC+3 (21:30 UTC is next day in Riyadh)", () => expect(todayInRiyadh(new Date("2026-12-07T21:30:00Z"))).toBe("2026-12-08"));
});
