import { normalizeDigits } from "./normalize";

/** Saudi national ID / iqama numbers are 10 digits starting 1 (citizen) or 2 (resident) and pass the Luhn check. */
export function saudiIdValid(id: string): boolean {
  if (!/^[12]\d{9}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let d = Number(id[i]);
    if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Best valid 10-digit ID found in OCR text; checksum-valid candidates win, so misreads are filtered out. */
export function extractId(text: string): string | null {
  const t = normalizeDigits(text);
  const runs = t.match(/\d[\d\s]{8,}\d/g) ?? [];
  const cands = new Set<string>();
  for (const r of runs) {
    const d = r.replace(/\s/g, "");
    for (let i = 0; i + 10 <= d.length && i < 6; i++) cands.add(d.slice(i, i + 10));
  }
  for (const c of cands) if (saudiIdValid(c)) return c;
  return null;
}

const NAT: Record<string, string> = {
  SAU: "سعودي", EGY: "مصري", PAK: "باكستاني", IND: "هندي", BGD: "بنغلاديشي", YEM: "يمني", SDN: "سوداني", SYR: "سوري",
  JOR: "أردني", PSE: "فلسطيني", PHL: "فلبيني", IDN: "إندونيسي", NPL: "نيبالي", LKA: "سريلانكي", ETH: "إثيوبي",
  ERI: "إريتري", SOM: "صومالي", AFG: "أفغاني", MMR: "ميانماري", TCD: "تشادي", NGA: "نيجيري", MAR: "مغربي", TUN: "تونسي",
  DZA: "جزائري", LBN: "لبناني", IRQ: "عراقي", TUR: "تركي", KEN: "كيني", UGA: "أوغندي",
};

/** Reads the machine-readable zone (back of ID/iqama): Latin name and nationality code. */
export function parseMrz(text: string): { nameLatin: string | null; nationality: string | null } {
  const lines = text.toUpperCase().split(/\r?\n/).map((l) => l.replace(/\s/g, "")).filter(Boolean);
  let nameLatin: string | null = null;
  const nameLine = lines.find((l) => /^[A-Z<]{8,}$/.test(l) && l.includes("<<") && !l.startsWith("I<") && !l.startsWith("ID"));
  if (nameLine) {
    const [sur, given = ""] = nameLine.split("<<");
    const n = `${given.replace(/</g, " ")} ${sur.replace(/</g, " ")}`.trim().replace(/\s+/g, " ");
    if (n.length >= 3) nameLatin = n;
  }
  let nationality: string | null = null;
  for (const l of lines) {
    const m = l.match(/\d{6}\d[MF<]\d{6}\d([A-Z]{3})/);
    if (m && NAT[m[1]]) { nationality = NAT[m[1]]; break; }
  }
  return { nameLatin, nationality };
}

const AR_LABEL = /(المملكة|العربية|السعودية|وزارة|الداخلية|بطاقة|هوية|الهوية|إقامة|اقامة|مقيم|رقم|الجنسية|الميلاد|الانتهاء|تاريخ|المهنة|صاحب|العمل|الديانة|الجنس|ذكر|أنثى|الاسم|الإصدار|هجري|ميلادي|وطنية|الأحوال|المدنية)/;

/** Picks the holder's Arabic name from the front of the card: after the «الاسم» label, else the best name-like line. */
export function pickArabicName(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/[^؀-ۿ\s]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const clean = (s: string) => s.replace(/الاسم|الإسم|اسم/g, "").trim();
  const labelled = lines.find((l) => /(^|\s)(الاسم|الإسم)(\s|$)/.test(l));
  if (labelled) { const n = clean(labelled); if (n.split(" ").length >= 2) return n; }
  const cands = lines.filter((l) => { const w = l.split(" "); return w.length >= 3 && w.length <= 5 && w.every((x) => x.length >= 2) && !AR_LABEL.test(l); });
  return cands.sort((a, b) => b.length - a.length)[0] ?? null;
}

/** Words written after a label (e.g. «المهنة») on the card, with other card labels removed. */
export function pickLabelled(text: string, label: RegExp, maxWords = 3): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/[^؀-ۿ\s]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const line = lines.find((l) => label.test(l));
  if (!line) return null;
  const rest = line.replace(new RegExp(label.source, "g"), " ").split(" ").filter((w) => w.length >= 2 && !AR_LABEL.test(w));
  if (!rest.length || rest.length > maxWords) return null;
  return rest.join(" ");
}

export type IdFields = { fullName?: string; nameIsLatin?: boolean; nationalId?: string; nationality?: string; profession?: string };

/** Merges the text read from one or more card images into form fields. */
export function mergeIdText(texts: { eng: string; ara: string }[]): IdFields {
  const out: IdFields = {};
  let latin: string | null = null;
  for (const t of texts) {
    out.nationalId ??= extractId(t.eng) ?? extractId(t.ara) ?? undefined;
    const m = parseMrz(t.eng);
    latin ??= m.nameLatin;
    out.nationality ??= pickLabelled(t.ara, /الجنسية/, 2) ?? undefined;
    out.profession ??= pickLabelled(t.ara, /المهنة/, 3) ?? undefined;
    const ar = pickArabicName(t.ara);
    if (ar && !out.fullName) out.fullName = ar;
  }
  if (!out.nationality) for (const t of texts) { const n = parseMrz(t.eng).nationality; if (n) { out.nationality = n; break; } }
  if (!out.fullName && latin) { out.fullName = latin; out.nameIsLatin = true; }
  if (!out.nationality && out.nationalId?.startsWith("1")) out.nationality = "سعودي";
  return out;
}
