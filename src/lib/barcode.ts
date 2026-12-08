/** Grayscale pixels, row-major, one byte per pixel. */
export type Gray = { data: ArrayLike<number>; width: number; height: number };
export type Box = { x0: number; y0: number; x1: number; y1: number };

/**
 * Finds a 1-D barcode (dark vertical bars that repeat down many rows) and returns the strip just below it,
 * where resident IDs print the ID number in plain Latin digits. Returns null when no barcode is found.
 */
export function findBarcodeCaption(img: Gray): Box | null {
  const { data, width: w, height: h } = img;
  let sum = 0; for (let i = 0; i < w * h; i++) sum += data[i];
  const mean = sum / (w * h), th = mean * 0.8;
  const dark = (x: number, y: number) => data[y * w + x] < th;
  // Rows that look like bars: many dark/light transitions and nearly identical to the row above.
  const bar = new Array<boolean>(h).fill(false);
  for (let y = 1; y < h; y++) {
    let tr = 0, same = 0, prev = dark(0, y);
    for (let x = 0; x < w; x++) { const d = dark(x, y); if (d !== prev) tr++; prev = d; if (d === dark(x, y - 1)) same++; }
    bar[y] = tr >= 24 && same / w > 0.97;
  }
  // Longest block of bar rows (tolerating 2-row gaps).
  let best: [number, number] | null = null;
  for (let y = 1; y < h;) {
    if (!bar[y]) { y++; continue; }
    let s = y, e = y, gap = 0;
    while (e + 1 < h && (bar[e + 1] || gap < 2)) { e++; gap = bar[e] ? 0 : gap + 1; }
    e -= gap;
    if (!best || e - s > best[1] - best[0]) best = [s, e];
    y = e + 1;
  }
  if (!best || best[1] - best[0] < Math.max(12, h * 0.02)) return null;
  const [y0, y1] = best;
  // Columns that stay dark through most of the block are bars; the widest run of close bars is the barcode.
  const cols: number[] = [];
  for (let x = 0; x < w; x++) { let d = 0; for (let y = y0; y <= y1; y++) if (dark(x, y)) d++; if (d / (y1 - y0 + 1) > 0.8) cols.push(x); }
  if (cols.length < 10) return null;
  let bs = cols[0], be = cols[0], bBest: [number, number] = [bs, be];
  for (let i = 1; i < cols.length; i++) {
    if (cols[i] - cols[i - 1] <= 14) be = cols[i]; else { if (be - bs > bBest[1] - bBest[0]) bBest = [bs, be]; bs = be = cols[i]; }
  }
  if (be - bs > bBest[1] - bBest[0]) bBest = [bs, be];
  const bh = y1 - y0 + 1, pad = Math.round((bBest[1] - bBest[0]) * 0.08);
  return { x0: Math.max(0, bBest[0] - pad), x1: Math.min(w, bBest[1] + pad), y0: Math.min(h - 1, y1 + 1), y1: Math.min(h, y1 + 1 + Math.round(bh * 0.9)) };
}

/** Crop candidates around the caption: the barcode width, its centre, and slightly different heights. */
export function captionBoxes(b: Box, w: number, h: number): Box[] {
  const bw = b.x1 - b.x0, ch = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, out: Box[] = [];
  for (const wf of [0.66, 0.5, 1]) for (const [dy0, dy1] of [[1, -3], [0, 0], [3, -1]]) {
    out.push({ x0: Math.max(0, Math.round(cx - (bw * wf) / 2)), x1: Math.min(w, Math.round(cx + (bw * wf) / 2)), y0: Math.max(0, b.y0 + dy0), y1: Math.min(h, b.y1 + dy1 + (ch < 20 ? 4 : 0)) });
  }
  return out;
}
