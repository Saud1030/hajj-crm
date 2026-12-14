/** Output sizes at 300 dpi: Saudi ID card (ID-1, 85.6 x 54 mm) and the 4 x 4 cm personal photo. */
export const FIT = {
  id: { w: 1011, h: 638 },
  portrait: { w: 472, h: 472 },
} as const;
export type FitShape = keyof typeof FIT;

/** Largest rectangle of the target aspect inside the source; yBias 0 = top edge, 0.5 = centered. */
export function coverRect(sw: number, sh: number, tw: number, th: number, yBias = 0.5) {
  const target = tw / th;
  let w = sw, h = sw / target;
  if (h > sh) { h = sh; w = sh * target; }
  return { x: (sw - w) / 2, y: (sh - h) * yBias, w, h };
}

/** Crops and resizes an image file to the exact size of the shape (JPEG). Non-images and failures pass through untouched. */
export async function fitImage(f: File, shape: FitShape): Promise<File> {
  if (!f.type.startsWith("image/")) return f;
  try {
    const bmp = await createImageBitmap(f);
    const { w, h } = FIT[shape];
    // Faces sit in the upper part of a portrait shot, so bias the square crop upward.
    const r = coverRect(bmp.width, bmp.height, w, h, shape === "portrait" ? 0.3 : 0.5);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    g.drawImage(bmp, r.x, r.y, r.w, r.h, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.9));
    return blob ? new File([blob], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}
