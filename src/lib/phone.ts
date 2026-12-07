import { normalizeDigits } from "./normalize";

/** Saudi-first phone to international digits for wa.me links; null when unusable. */
export function toWhatsappNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = normalizeDigits(raw).replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("05") && d.length === 10) d = "966" + d.slice(1);
  else if (d.startsWith("5") && d.length === 9) d = "966" + d;
  return d.length >= 11 && d.length <= 15 ? d : null;
}
