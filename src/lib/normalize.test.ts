import { describe, it, expect } from "vitest";
import { normalizeDigits } from "./normalize";

describe("normalizeDigits", () => {
  it("converts Arabic-Indic digits", () => expect(normalizeDigits("٠٥٥١٢٣٤٥٦٧")).toBe("0551234567"));
  it("converts Persian digits and strips spaces", () => expect(normalizeDigits("۱۲۳ ۴۵")).toBe("12345"));
  it("keeps Latin digits", () => expect(normalizeDigits("0551-234 567")).toBe("0551234567"));
});
