import { describe, it, expect } from "vitest";
import { coverRect, FIT } from "./imagefit";

describe("coverRect", () => {
  it("crops a 4:3 landscape photo to the ID aspect, centered", () => {
    const r = coverRect(4000, 3000, FIT.id.w, FIT.id.h);
    expect(r.w).toBe(4000);
    expect(r.w / r.h).toBeCloseTo(FIT.id.w / FIT.id.h, 3);
    expect(r.y).toBeCloseTo((3000 - r.h) / 2, 3);
  });
  it("crops a portrait photo to a square, biased to the top for faces", () => {
    const r = coverRect(3000, 4000, FIT.portrait.w, FIT.portrait.h, 0.3);
    expect(r.w).toBe(3000); expect(r.h).toBe(3000);
    expect(r.y).toBeCloseTo(300, 3);
  });
  it("uses the full height when the source is wider than the target", () => {
    const r = coverRect(6000, 2000, FIT.id.w, FIT.id.h);
    expect(r.h).toBe(2000);
    expect(r.x).toBeCloseTo((6000 - r.w) / 2, 3);
  });
  it("sizes are 300 dpi: 85.6x54 mm ID and 4x4 cm photo", () => {
    expect(Math.round(FIT.id.w / 300 * 25.4)).toBe(86); expect(Math.round(FIT.id.h / 300 * 25.4)).toBe(54);
    expect(Math.round(FIT.portrait.w / 300 * 25.4)).toBe(40);
  });
});
