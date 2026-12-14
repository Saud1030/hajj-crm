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
    // Right-to-left OCR can hand the digits back reversed.
    const rev = [...d].reverse().join("");
    for (let i = 0; i + 10 <= rev.length && i < 6; i++) cands.add(rev.slice(i, i + 10));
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
export function parseMrz(text: string): { nameLatin: string | null; nationality: string | null; birthDate: string | null; idExpiry: string | null } {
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
    const m = l.match(/\d{6}\d[MF<]\d{6}\d([A-Z]{3})/) ?? l.match(/[MF<]\d{6,7}([A-Z]{3})/);
    if (m && NAT[m[1]]) { nationality = NAT[m[1]]; break; }
  }
  let birthDate: string | null = null, idExpiry: string | null = null;
  for (const l of lines) {
    const m = l.match(/(\d{6})\d[MF<](\d{6})\d[A-Z]{3}/);
    if (!m) continue;
    const yy2 = new Date().getFullYear() % 100;
    const d = (s: string, born: boolean) => {
      const yy = +s.slice(0, 2), mm = +s.slice(2, 4), dd = +s.slice(4, 6);
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
      const yyyy = born ? (yy > yy2 ? 1900 + yy : 2000 + yy) : 2000 + yy;
      return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    };
    birthDate = d(m[1], true); idExpiry = d(m[2], false); break;
  }
  return { nameLatin, nationality, birthDate, idExpiry };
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

const lev = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
/** Snaps an OCR'd word/phrase to the closest known spelling (tolerating ~1 error per 4 letters); null when nothing is close. */
export function snapTo(text: string, list: readonly string[]): string | null {
  const t = text.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
  let best: string | null = null, bd = Infinity;
  for (const w of list) {
    const n = w.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
    const d = lev(t, n);
    if (d < bd && d <= Math.floor(n.length / 4)) { bd = d; best = w; }
  }
  return best;
}

/** Common iqama professions; used to correct misread letters and to find the profession even when the label is lost. */
export const PROFESSIONS = [
  "سائق", "سائق خاص", "سائق شاحنة", "سائق حافلة", "سائق نقل", "عامل", "عامل نظافة", "عامل بناء", "عامل عادي", "فني", "فني كهرباء", "فني سباكة", "فني صيانة", "فني تكييف",
  "مشرف", "مشرف عمال", "محاسب", "مدير", "مدير مبيعات", "مندوب مبيعات", "بائع", "كاشير", "طباخ", "طباخ ماهر", "نجار", "حداد", "دهان", "سباك", "كهربائي", "ميكانيكي",
  "حارس أمن", "حارس", "خياط", "حلاق", "مزارع", "راعي", "عامل زراعي", "مهندس", "فني حاسب", "ممرض", "مساعد", "إداري", "سكرتير", "منسق", "مرشد", "مرشد سياحي", "عامل مطعم",
  "عامل مستودع", "أمين مستودع", "مساح", "لحام", "مبلط", "مراقب", "منظف", "خادم", "مشغل", "مشغل آلة", "مصور", "مترجم", "مندوب",
] as const;
export const NATIONALITIES = [
  "سعودي", "السعودية", "مصري", "مصر", "يمني", "اليمن", "سوداني", "السودان", "سوري", "سوريا", "أردني", "الأردن", "فلسطيني", "فلسطين", "لبناني", "لبنان", "عراقي", "العراق",
  "باكستاني", "باكستان", "هندي", "الهند", "بنغلاديشي", "بنغلاديش", "إندونيسي", "اندونيسيا", "فلبيني", "الفلبين", "نيبالي", "نيبال", "سريلانكي", "سريلانكا", "أفغاني", "افغانستان",
  "إثيوبي", "اثيوبيا", "إريتري", "اريتريا", "صومالي", "الصومال", "كيني", "كينيا", "أوغندي", "اوغندا", "نيجيري", "نيجيريا", "تشادي", "تشاد", "ميانماري", "ميانمار", "مغربي", "المغرب",
  "تونسي", "تونس", "جزائري", "الجزائر", "تركي", "تركيا",
] as const;

const RELIGION = /^(الاسلام|الإسلام|مسلم|الديانة)$/;
/** Words written after a label (e.g. «الجنسية»), stopping at a "/" or the next card label. The value may sit on the next line. */
export function pickLabelled(text: string, label: RegExp, maxWords = 3): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\//g, " | ").replace(/[^؀-ۿ|\s]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const take = (words: string[]) => {
    const out: string[] = [];
    for (const w of words) { if (w === "|" || AR_LABEL.test(w) || RELIGION.test(w)) break; if (w.length >= 2) out.push(w); }
    return out;
  };
  const i = lines.findIndex((l) => label.test(l));
  if (i < 0) return null;
  const m = label.exec(lines[i])!;
  let rest = take(lines[i].slice(m.index + m[0].length).split(" ").filter(Boolean));
  if (!rest.length) rest = take(lines[i].slice(0, m.index).split(" ").filter(Boolean).reverse()).reverse();
  if (!rest.length && lines[i + 1] && !AR_LABEL.test(lines[i + 1])) rest = take(lines[i + 1].split(" ").filter(Boolean));
  if (!rest.length || rest.length > maxWords) return null;
  return rest.join(" ");
}

const EN_COUNTRY: Record<string, string> = {
  PAKISTAN: "باكستاني", INDIA: "هندي", BANGLADESH: "بنغلاديشي", EGYPT: "مصري", YEMEN: "يمني", SUDAN: "سوداني", SYRIA: "سوري", JORDAN: "أردني", PHILIPPINES: "فلبيني",
  INDONESIA: "إندونيسي", NEPAL: "نيبالي", "SRI LANKA": "سريلانكي", ETHIOPIA: "إثيوبي", ERITREA: "إريتري", SOMALIA: "صومالي", AFGHANISTAN: "أفغاني", MYANMAR: "ميانماري",
  NIGERIA: "نيجيري", KENYA: "كيني", UGANDA: "أوغندي", MOROCCO: "مغربي", TUNISIA: "تونسي", ALGERIA: "جزائري", LEBANON: "لبناني", IRAQ: "عراقي", TURKEY: "تركي", CHAD: "تشادي", PALESTINE: "فلسطيني",
};
/** Last-resort nationality: any short Arabic/English line that is (close to) a known nationality or country, ignoring the Saudi header on residents' cards. */
export function guessNationality(texts: { eng: string; ara: string }[], resident: boolean): string | null {
  const list = resident ? NATIONALITIES.filter((n) => !/سعود/.test(n)) : NATIONALITIES;
  for (const t of texts) {
    for (const l of t.ara.split(/\r?\n/)) {
      const c = l.replace(/[^؀-ۿ\s]/g, " ").replace(/\s+/g, " ").trim();
      if (c.length >= 3 && c.split(" ").length <= 2 && !AR_LABEL.test(c)) { const m = snapTo(c, list); if (m) return m; }
    }
    for (const w of t.ara.split(/\s+/)) { const c = w.replace(/[^؀-ۿ]/g, ""); if (c.length >= 4 && !AR_LABEL.test(c)) { const m = snapTo(c, list); if (m) return m; } }
    const up = t.eng.toUpperCase();
    for (const [k, v] of Object.entries(EN_COUNTRY)) if (new RegExp(`\\b${k}\\b`).test(up)) return v;
  }
  return null;
}

/** Gregorian date printed right after a label (year first or last). Hijri years are skipped, not converted. */
export function pickDate(text: string, label: RegExp): string | null {
  for (const line of normalizeDigits(text).split(/\r?\n/)) {
    const at = label.exec(line);
    if (!at) continue;
    const m = /^\D{0,8}?(\d{1,4})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,4})/.exec(line.slice(at.index + at[0].length));
    if (!m) continue;
    const [y, d] = m[1].length === 4 ? [m[1], m[3]] : [m[3], m[1]];
    const mm = Number(m[2]), dd = Number(d);
    if (!/^(19|20)\d\d$/.test(y) || mm < 1 || mm > 12 || dd < 1 || dd > 31) continue;
    return `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  }
  return null;
}

export type IdFields = { fullName?: string; nameIsLatin?: boolean; nationalId?: string; nationality?: string; profession?: string; birthDate?: string; idExpiry?: string };

/** Merges the text read from one or more card images into form fields. */
export function mergeIdText(texts: { eng: string; ara: string }[]): IdFields {
  const out: IdFields = {};
  let latin: string | null = null;
  for (const t of texts) {
    out.nationalId ??= extractId(t.eng) ?? extractId(t.ara) ?? undefined;
    const m = parseMrz(t.eng);
    latin ??= m.nameLatin;
    if (m.birthDate) out.birthDate ??= m.birthDate;
    if (m.idExpiry) out.idExpiry ??= m.idExpiry;
    const born = pickDate(t.ara, /الميلاد/);
    if (born) out.birthDate ??= born;
    const ends = pickDate(t.ara, /الانتهاء/);
    if (ends) out.idExpiry ??= ends;
    const nat = pickLabelled(t.ara, /الجنسية/, 2);
    if (nat) out.nationality ??= snapTo(nat, NATIONALITIES) ?? nat;
    const prof = pickLabelled(t.ara, /المهنة/, 3);
    if (prof && prof.replace(/\s/g, "").length >= 3) out.profession ??= snapTo(prof, PROFESSIONS) ?? prof;
    const ar = pickArabicName(t.ara);
    if (ar && !out.fullName) out.fullName = ar;
  }
  if (!out.profession && out.nationalId?.startsWith("2")) {
    // Label lost to OCR: look for any line that is (close to) a known profession.
    for (const t of texts) for (const l of t.ara.split(/\r?\n/)) { const c = l.replace(/[^؀-ۿ\s]/g, " ").replace(/\s+/g, " ").trim(); if (c.length >= 3 && c.split(" ").length <= 3) { const m = snapTo(c, PROFESSIONS); if (m) { out.profession = m; break; } } }
  }
  if (!out.nationality) for (const t of texts) { const n = parseMrz(t.eng).nationality; if (n) { out.nationality = n; break; } }
  if (!out.fullName && latin) { out.fullName = latin; out.nameIsLatin = true; }
  if (!out.nationality) out.nationality = guessNationality(texts, out.nationalId?.startsWith("2") ?? false) ?? undefined;
  if (!out.nationality && out.nationalId?.startsWith("1")) out.nationality = "سعودي";
  return out;
}
