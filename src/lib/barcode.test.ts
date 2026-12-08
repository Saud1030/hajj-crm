import { describe, it, expect } from "vitest";
import { findBarcodeCaption, captionBoxes } from "./barcode";

function synth() {
  const w = 400, h = 300, data = new Uint8Array(w * h).fill(235);
  for (let y = 200; y < 250; y++) for (let x = 100; x < 300; x++) if (x % 6 < 3) data[y * w + x] = 20;
  return { data, width: w, height: h };
}
describe("barcode caption locator", () => {
  it("finds the strip just under a barcode", () => {
    const b = findBarcodeCaption(synth())!;
    expect(b).not.toBeNull();
    expect(b.y0).toBeGreaterThanOrEqual(250);
    expect(b.x0).toBeLessThanOrEqual(110); expect(b.x1).toBeGreaterThanOrEqual(290);
  });
  it("returns null when there is no barcode", () => {
    const w = 200, h = 200;
    expect(findBarcodeCaption({ data: new Uint8Array(w * h).fill(200), width: w, height: h })).toBeNull();
  });
  it("offers several crop candidates inside the image", () => {
    const b = findBarcodeCaption(synth())!;
    const c = captionBoxes(b, 400, 300);
    expect(c.length).toBeGreaterThan(3);
    for (const x of c) { expect(x.x0).toBeGreaterThanOrEqual(0); expect(x.x1).toBeLessThanOrEqual(400); expect(x.y1).toBeLessThanOrEqual(300); }
  });
});
