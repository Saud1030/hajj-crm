/** "14:05" -> "2:05 PM". Anything that is not HH:MM is returned unchanged. */
export function fmt12(t?: string | null): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(t ?? "");
  if (!m) return t ?? "";
  const h = Number(m[1]);
  if (h > 23) return t ?? "";
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}
