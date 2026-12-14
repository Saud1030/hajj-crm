import { describe, it, expect, beforeAll, vi } from "vitest";
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
import { eq } from "drizzle-orm";
import { makeTestDb, seedCompany } from "./testdb";
import { db } from "@/db";
import { applicants, interviewSlots, registrationLinks } from "@/db/schema";
import { setSessionOverride } from "./session";
import { registerViaLink } from "./join";
import { selfBook } from "./selfbook";
import { checkIdentity, gateToken, gateValid, findGuide } from "./applicant-gate";
import { fileUrl } from "./files";
import { missingFields, statusLabel } from "./recruitment";
import { selectForInterview, setApplicantStatus, setFieldTour, nominate } from "@/app/(app)/recruitment/actions";

const T = "2026-12-14", ID = "1000000008";
let c: string, ap: string, slot: string;
const status = async () => (await db.select().from(applicants).where(eq(applicants.id, ap)))[0].status;
beforeAll(async () => {
  const d = await makeTestDb(); c = await seedCompany(d);
  setSessionOverride({ userId: "00000000-0000-0000-0000-000000000001", companyId: c, role: "admin", name: "a" });
  await db.insert(registrationLinks).values({ companyId: c, token: "guidelink12345", capacity: 2, kind: "guide" });
  slot = (await db.insert(interviewSlots).values({ companyId: c, date: "2026-12-20", startTime: "10:00", endTime: "10:30", capacity: "2" }).returning())[0].id;
});

describe("guide path", () => {
  it("registers as a guide even though the form sends no kind", async () => {
    const r = await registerViaLink("guidelink12345", { fullName: "محمد أحمد علي", phone: "0551234567", kind: "employee", nationalId: ID,
      photoUrl: fileUrl(`${c}/join/a.jpg`), idPhotoUrl: fileUrl(`${c}/join/b.jpg`) });
    if (!r.ok) throw new Error(r.error);
    ap = r.cardId;
    const [a] = await db.select().from(applicants).where(eq(applicants.id, ap));
    expect(a.kind).toBe("guide");
    expect(statusLabel(a.status, a.kind)).toBe("بانتظار الموافقة");
    expect(missingFields(a)).toContain("المهنة");
  });
  it("cannot book before approval, can after", async () => {
    expect((await selfBook(ap, slot, "", T, true)).ok).toBe(false);
    expect((await selectForInterview(ap)).ok).toBe(true);
    expect((await selfBook(ap, slot, "", T, true)).ok).toBe(true);
  });
  it("checks the ID number", async () => {
    expect((await checkIdentity(ap, "1000000016")).ok).toBe(false);
    expect((await checkIdentity(ap, ID)).ok).toBe(true);
    expect(gateValid(ap, gateToken(ap))).toBe(true);
    expect(gateValid(ap, "x")).toBe(false);
  });
  it("fixed guide page needs both the ID and the matching mobile", async () => {
    expect((await findGuide(ID, "0550000000", "1.1.1.1")).ok).toBe(false);
    expect(await findGuide(ID, "966551234567", "1.1.1.1")).toEqual({ ok: true, applicantId: ap });
  });
  it("accept, field tour, nomination", async () => {
    expect((await nominate(ap)).ok).toBe(false);
    expect((await setApplicantStatus(ap, "accepted")).ok).toBe(true);
    expect((await nominate(ap)).ok).toBe(false); // no tour yet
    expect((await setFieldTour(ap, { date: "2026-12-25" }, T)).ok).toBe(true);
    expect((await nominate(ap)).ok).toBe(true);
    expect(await status()).toBe("nominated");
  });
});
