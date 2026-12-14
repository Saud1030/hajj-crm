import { describe, it, expect } from "vitest";
import { fmt12 } from "./time12";
describe("fmt12", () => {
  it("formats AM/PM", () => {
    expect(fmt12("00:05")).toBe("12:05 AM");
    expect(fmt12("09:30:00")).toBe("9:30 AM");
    expect(fmt12("12:00")).toBe("12:00 PM");
    expect(fmt12("14:45")).toBe("2:45 PM");
    expect(fmt12(null)).toBe("");
    expect(fmt12("abc")).toBe("abc");
  });
});
