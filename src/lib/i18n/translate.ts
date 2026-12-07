import { EN, PATTERNS } from "./dict";

/** Translate one rendered string to English; returns the input unchanged when unknown. */
export function toEnglish(raw: string): string {
  const lead = raw.match(/^\s*/)![0], trail = raw.match(/\s*$/)![0];
  const core = raw.trim();
  if (!core || !/[؀-ۿ]/.test(core)) return raw;
  const hit = EN[core];
  if (hit) return lead + hit + trail;
  for (const [re, fn] of PATTERNS) {
    const m = core.match(re);
    if (m) return lead + fn(m, (s) => EN[s] ?? s) + trail;
  }
  // Fallback: translate comma-separated parts ("a، b، c") and " - " lists.
  const parts = core.split(/\s*[،,]\s*/);
  if (parts.length > 1 && parts.every((p) => EN[p] || !/[؀-ۿ]/.test(p))) return lead + parts.map((p) => EN[p] ?? p).join(", ") + trail;
  return raw;
}
