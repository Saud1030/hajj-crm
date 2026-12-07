export const SIZES: { value: string; label: string }[] = [
  { value: "XS", label: "XS (Extra Small) / صغير جداً" },
  { value: "S", label: "S (Small) / صغير" },
  { value: "M", label: "M (Medium) / وسطة" },
  { value: "L", label: "L (Large) / كبير" },
  { value: "XL", label: "XL (Extra Large) / كبير جداً" },
  { value: "XXL", label: "XXL (Double XL) / دبل إكس إل" },
  { value: "XXXL", label: "XXXL (Triple XL) / تربل إكس إل" },
];
const OTHER = "OTHER";
const NO_TITLE = "بدون مسمى";

export type OfficeRow = { size: string; label: string; required: number; printed: number };
export type OfficeGroup = { title: string; rows: OfficeRow[]; required: number; printed: number };

/** Groups uniform orders by job title and size. Sizes outside the standard list fall under "غير محدد". */
export function buildOfficeReport(items: { title: string | null; size: string | null; printed: boolean }[]): OfficeGroup[] {
  const groups = new Map<string, Map<string, { required: number; printed: number }>>();
  for (const it of items) {
    const t = it.title?.trim() || NO_TITLE;
    const key = SIZES.some((x) => x.value === it.size) ? it.size! : OTHER;
    const g = groups.get(t) ?? new Map();
    const c = g.get(key) ?? { required: 0, printed: 0 };
    c.required++; if (it.printed) c.printed++;
    g.set(key, c); groups.set(t, g);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, "ar")).map(([title, g]) => {
    const rows: OfficeRow[] = SIZES.map((x) => ({ size: x.value, label: x.label, required: g.get(x.value)?.required ?? 0, printed: g.get(x.value)?.printed ?? 0 }));
    if (g.has(OTHER)) rows.push({ size: OTHER, label: "غير محدد", ...g.get(OTHER)! });
    return { title, rows, required: rows.reduce((a, r) => a + r.required, 0), printed: rows.reduce((a, r) => a + r.printed, 0) };
  });
}
