import { describe, it, expect } from "vitest";
import { saudiIdValid, extractId, parseMrz, pickArabicName, pickDate, pickLabelled, guessNationality, snapTo, PROFESSIONS, NATIONALITIES, mergeIdText } from "./idscan";

const withCheck = (first9: string) => { for (let c = 0; c < 10; c++) if (saudiIdValid(first9 + c)) return first9 + c; throw new Error(); };
const ID = withCheck("108765432");

describe("ID card reading", () => {
  it("validates the checksum", () => {
    expect(saudiIdValid(ID)).toBe(true);
    expect(saudiIdValid(ID.slice(0, 9) + ((Number(ID[9]) + 1) % 10))).toBe(false);
    expect(saudiIdValid("3087654321")).toBe(false);
    expect(saudiIdValid("12345")).toBe(false);
  });
  it("finds the ID among noise, Arabic digits and spaces, ignoring bad reads", () => {
    expect(extractId(`رقم الهوية\n${ID}\n1442/05/03`)).toBe(ID);
    expect(extractId(ID.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]))).toBe(ID);
    expect(extractId(`${ID.slice(0, 5)} ${ID.slice(5)}`)).toBe(ID);
    expect(extractId("1087654320 99999")).toBe(extractId("1087654320 99999")); // no throw
    expect(extractId("abc 12 xyz")).toBeNull();
  });
  it("reads the MRZ name and nationality", () => {
    const mrz = `IDSAU1234567890<<<<<<<<<<<<<<<\n9001019M2501015SAU<<<<<<<<<<<6\nALQAHTANI<<MOHAMMED<ABDULLAH<<<<`;
    expect(parseMrz(mrz)).toEqual({ nameLatin: "MOHAMMED ABDULLAH ALQAHTANI", nationality: "سعودي", birthDate: "1990-01-01", idExpiry: "2025-01-01" });
  });
  it("picks the Arabic name from the front of the card", () => {
    expect(pickArabicName("المملكة العربية السعودية\nبطاقة الهوية الوطنية\nالاسم: محمد عبدالله القحطاني\nالجنسية سعودي")).toBe("محمد عبدالله القحطاني");
    expect(pickArabicName("وزارة الداخلية\nمحمد عبدالله سعيد القحطاني\nرقم الهوية")).toBe("محمد عبدالله سعيد القحطاني");
    expect(pickArabicName("المملكة العربية السعودية")).toBeNull();
  });
  it("merges front and back images, preferring Arabic names and defaulting Saudi nationality", () => {
    const f = mergeIdText([{ eng: ID, ara: "الاسم محمد عبدالله القحطاني" }, { eng: "IDSAU<<\nALQAHTANI<<MOHAMMED<<<<<<<", ara: "" }]);
    expect(f).toEqual({ fullName: "محمد عبدالله القحطاني", nationalId: ID, nationality: "سعودي" });
    const g = mergeIdText([{ eng: `${ID}\nALQAHTANI<<MOHAMMED<<<<<<<<`, ara: "" }]);
    expect(g.fullName).toBe("MOHAMMED ALQAHTANI");
    expect(g.nameIsLatin).toBe(true);
  });
  it("reads nationality and profession as written on the iqama, falling back to the MRZ", () => {
    expect(pickLabelled("الجنسية باكستان", /الجنسية/, 2)).toBe("باكستان");
    expect(pickLabelled("المهنة: سائق خاص", /المهنة/, 3)).toBe("سائق خاص");
    expect(pickLabelled("المهنة", /المهنة/, 3)).toBeNull();
    const f = mergeIdText([{ eng: "2087654320", ara: "الاسم أحمد خان علي\nالجنسية باكستان\nالمهنة سائق" }]);
    expect(f).toMatchObject({ nationality: "باكستان", profession: "سائق" });
    const g = mergeIdText([{ eng: `IDSAU<<\n9001019M2501015PAK<<<<<<<<<<<6`, ara: "" }, { eng: "2087654320", ara: "" }]);
    expect(g.nationality).toBe("باكستاني");
  });
  it("corrects OCR slips against known professions and nationalities", () => {
    expect(snapTo("سانق", PROFESSIONS)).toBe("سائق");
    expect(snapTo("عاءل", PROFESSIONS)).toBe("عامل");
    expect(snapTo("باكستاين", NATIONALITIES)).toBe("باكستان");
    expect(snapTo("كلمة غريبة جدا", PROFESSIONS)).toBeNull();
  });
  it("takes the value from the next line and finds a profession when the label is lost", () => {
    expect(pickLabelled("المهنة\nسائق", /المهنة/, 3)).toBe("سائق");
    const f = mergeIdText([{ eng: withCheck("208765432"), ara: "الاسم أحمد خان علي\nسانق\nباكستان" }]);
    expect(f.profession).toBe("سائق");
  });
  it("fills nationality for residents even when the label and MRZ are lost", () => {
    const id = withCheck("208765432");
    expect(mergeIdText([{ eng: id, ara: "المملكة العربية السعودية\nالاسم أحمد خان علي\nباكستان" }]).nationality).toBe("باكستان");
    expect(mergeIdText([{ eng: `${id}\nNATIONALITY PAKISTAN`, ara: "المملكة العربية السعودية" }]).nationality).toBe("باكستاني");
    expect(mergeIdText([{ eng: id, ara: "المملكة العربية السعودية" }]).nationality).toBeUndefined();
    expect(mergeIdText([{ eng: ID, ara: "" }]).nationality).toBe("سعودي");
    expect(guessNationality([{ eng: "", ara: "هندي" }], true)).toBe("هندي");
  });
  it("reads a real resident ID layout: unlabelled name, Arabic-Indic number, «ميانمار / مقيم» nationality", () => {
    const ara = ["المملكة العربية السعودية", "وزارة الداخلية", "هوية مقيم", "سعد ابوالعالم عبدالشكور حسين علي", "الرقم ٢٤١٦١٤٤٥٩٦ نسخة ٣",
      "مكان الإصدار ش/معالجة فئات العاصمة المقدسة", "الإصدار ١٤٤٧/٠٦/١٢ الميلاد ٢٠٠٧/٠١/٢٠", "المهنة سائق سيارة", "الجنسية ميانمار / مقيم الديانة الاسلام", "صاحب العمل مؤسسة ركاز النجاح التجارية"].join("\n");
    const f = mergeIdText([{ eng: "KINGDOM OF SAUDI ARABIA\n2416144596", ara }]);
    expect(f).toMatchObject({ fullName: "سعد ابوالعالم عبدالشكور حسين علي", nationalId: "2416144596", nationality: "ميانمار" });
    // label lost: the country word is still found, the card's «مقيم» is ignored
    expect(mergeIdText([{ eng: "2416144596", ara: "سعد ابوالعالم عبدالشكور حسين علي\nميانمار مقيم" }]).nationality).toBe("ميانمار");
  });
  it("finds an Arabic-Indic ID, also when the OCR returns it reversed or spaced", () => {
    const ar = "٢٤١٦١٤٤٥٩٦";
    expect(extractId(`الرقم ${ar} نسخة ٣`)).toBe("2416144596");
    expect(extractId([...ar].reverse().join(""))).toBe("2416144596");
    expect(extractId("٢٤١٦١ ٤٤٥٩٦")).toBe("2416144596");
    expect(extractId("٠٠٠٠٠٠٠٠٠٠")).toBeNull();
  });
  it("reads printed Gregorian birth and expiry dates and skips Hijri ones", () => {
    const f = mergeIdText([{ eng: "2416144596", ara: "الإصدار ١٤٤٧/٠٦/١٢ الميلاد ٢٠٠٧/٠١/٢٠\nتاريخ الانتهاء 05/03/2028" }]);
    expect(f).toMatchObject({ birthDate: "2007-01-20", idExpiry: "2028-03-05" });
    expect(pickDate("الانتهاء ١٤٤٩/٠١/٠١", /الانتهاء/)).toBeNull();
  });
});
