const AR = "٠١٢٣٤٥٦٧٨٩";
const FA = "۰۱۲۳۴۵۶۷۸۹";

/** Arabic-Indic and Persian digits to Latin; strips spaces and dashes. */
export function normalizeDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)))
    .replace(/[۰-۹]/g, (c) => String(FA.indexOf(c)))
    .replace(/[\s\-]/g, "");
}
