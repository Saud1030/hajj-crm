import { describe, it, expect } from "vitest";
import { toEnglish } from "./translate";
import { EN } from "./dict";

describe("toEnglish", () => {
  it("translates exact strings and keeps surrounding whitespace", () => {
    expect(toEnglish("حفظ")).toBe("Save");
    expect(toEnglish("  لوحة التحكم ")).toBe("  Dashboard ");
  });
  it("handles dynamic patterns", () => {
    expect(toEnglish("الغائبون اليوم (5)")).toBe("Absent today (5)");
    expect(toEnglish("متأخرة 3")).toBe("Overdue 3");
    expect(toEnglish("أحمد (مرشد)")).toBe("أحمد (Guide)");
    expect(toEnglish("3 من 10")).toBe("3 of 10");
  });
  it("leaves unknown Arabic and non-Arabic text alone", () => {
    expect(toEnglish("نص مجهول تماماً")).toBe("نص مجهول تماماً");
    expect(toEnglish("Hello 123")).toBe("Hello 123");
    expect(toEnglish("1234567890")).toBe("1234567890");
  });
  it("dictionary has no empty values", () => {
    for (const [k, v] of Object.entries(EN)) { expect(k.trim()).toBe(k); expect(v.length).toBeGreaterThan(0); }
  });
});
