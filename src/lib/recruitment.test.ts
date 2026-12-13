import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { searchPeople } from "@/app/(app)/people/actions";
import { addPartner, listPartners } from "@/app/(app)/org/actions";
import { addApplicant, listApplicants, updateApplicant, getApplicantById, selectForInterview, setApplicantStatus, convertApplicant, separate, applyToVacancy, assignPartner } from "@/app/(app)/recruitment/actions";
import { addVacancy, listVacancies, setVacancyStatus, addQuestion, listQuestions, addSlot, listSlots, bookAppointment, cancelAppointment, listAppointments, recordInterview, listInterviews } from "@/app/(app)/recruitment/hiring";
import { VIEWS, profileComplete } from "./recruitment";

let a: string; let b: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role: "admin" as const, name: "t" });
const find = async (name: string) => (await listApplicants()).find((x) => x.fullName === name)!;
beforeAll(async () => { const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B"); });
afterEach(() => setSessionOverride(undefined));

describe("profile completeness and views", () => {
  it("classifies incomplete, complete and created profiles", async () => {
    setSessionOverride(s(a));
    await addApplicant({ fullName: "ناقص", kind: "employee", phone: "0501111111" });
    const x = await find("ناقص");
    expect(profileComplete(x)).toBe(false);
    expect(VIEWS["profile-incomplete"].match(x)).toBe(true);
    expect((await updateApplicant(x.id, { fullName: "ناقص", kind: "employee", phone: "0501111111", nationalId: "٩٠٠", nationality: "سعودي", city: "مكة" })).ok).toBe(true);
    const y = await find("ناقص");
    expect(y.nationalId).toBe("900");
    expect(VIEWS["profile-complete"].match(y)).toBe(true);
    expect(VIEWS["profile-incomplete"].match(y)).toBe(false);
    expect((await updateApplicant(x.id, { fullName: " ", kind: "employee" })).ok).toBe(false);
  });
});

describe("hiring pipeline", () => {
  it("runs new → selected → interviewed → accepted → hired → separated, with guards", async () => {
    setSessionOverride(s(a));
    await addApplicant({ fullName: "مسار", kind: "guide", nationalId: "777", nationality: "سعودي", city: "مكة", phone: "0502222222" });
    const x = await find("مسار");
    expect((await selectForInterview(x.id)).ok).toBe(true);
    expect((await selectForInterview(x.id)).ok).toBe(false);
    expect((await convertApplicant(x.id)).ok).toBe(false);
    expect((await separate(x.id, "resigned")).ok).toBe(false);
    await addQuestion("لماذا تريد العمل معنا؟");
    expect((await addQuestion("لماذا تريد العمل معنا؟")).ok).toBe(false);
    const [q] = await listQuestions(true);
    expect((await recordInterview({ applicantId: x.id, result: "pass", ratings: { [q.id]: 9 } })).ok).toBe(false);
    const r = await recordInterview({ applicantId: x.id, result: "pass", ratings: { [q.id]: 4 }, notes: { [q.id]: "جيد" } });
    expect(r.ok && r.score).toBe(80);
    expect((await find("مسار")).status).toBe("interviewed");
    expect((await listInterviews())[0].name).toBe("مسار");
    expect((await setApplicantStatus(x.id, "accepted")).ok).toBe(true);
    expect((await convertApplicant(x.id, undefined, "contract")).ok).toBe(true);
    const h = await find("مسار");
    expect(h.status).toBe("hired");
    expect(VIEWS.contract.match(h)).toBe(true);
    expect(VIEWS.permanent.match(h)).toBe(false);
    expect((await searchPeople({ q: "777" }))[0].status).toBe("active");
    expect((await convertApplicant(x.id)).ok).toBe(false);
    expect((await separate(x.id, "terminated", "2026-12-10")).ok).toBe(true);
    expect(VIEWS.terminated.match(await find("مسار"))).toBe(true);
    expect((await searchPeople({ q: "777" }))[0].status).toBe("inactive");
    expect((await separate(x.id, "resigned")).ok).toBe(false);
  });
  it("hiring needs an id from the profile or the form; a duplicate id is refused", async () => {
    setSessionOverride(s(a));
    await addApplicant({ fullName: "بلا هوية", kind: "employee" });
    const x = await find("بلا هوية");
    await setApplicantStatus(x.id, "accepted");
    expect((await convertApplicant(x.id)).ok).toBe(false);
    expect((await convertApplicant(x.id, "777")).ok).toBe(false);
    expect((await convertApplicant(x.id, "888", "temporary")).ok).toBe(true);
    expect(VIEWS.temporary.match(await find("بلا هوية"))).toBe(true);
  });
});

describe("vacancies, slots, appointments", () => {
  it("validates vacancies and applications", async () => {
    setSessionOverride(s(a));
    expect((await addVacancy({ title: "", kind: "guide" })).ok).toBe(false);
    expect((await addVacancy({ title: "مرشد", kind: "guide", positions: 0 })).ok).toBe(false);
    expect((await addVacancy({ title: "مرشد حج", kind: "guide", positions: 2 })).ok).toBe(true);
    const [v] = await listVacancies();
    await addApplicant({ fullName: "متقدم وظيفة", kind: "guide" });
    await addApplicant({ fullName: "موظف خطأ", kind: "employee" });
    expect((await applyToVacancy((await find("موظف خطأ")).id, v.id)).ok).toBe(false);
    const applicantId = (await find("متقدم وظيفة")).id;
    expect((await applyToVacancy(applicantId, v.id)).ok).toBe(true);
    expect(VIEWS.applicants.match(await find("متقدم وظيفة"))).toBe(true);
    expect((await listVacancies())[0].applications).toBe(1);
    await setVacancyStatus(v.id, "closed");
    expect((await addApplicant({ fullName: "متأخر", kind: "guide", vacancyId: v.id })).ok).toBe(false);
    setSessionOverride(s(b));
    expect(await listVacancies()).toEqual([]);
    expect((await applyToVacancy(applicantId, v.id)).ok).toBe(false);
  });
  it("enforces slot rules, capacity, one appointment per applicant and company scope", async () => {
    setSessionOverride(s(a));
    const today = "2026-12-07";
    expect((await addSlot({ date: "2026-12-01", startTime: "09:00", endTime: "10:00" }, today)).ok).toBe(false);
    expect((await addSlot({ date: "2026-12-08", startTime: "10:00", endTime: "09:00" }, today)).ok).toBe(false);
    expect((await addSlot({ date: "2026-12-08", startTime: "9:00", endTime: "10:00" }, today)).ok).toBe(false);
    expect((await addSlot({ date: "2026-12-08", startTime: "09:00", endTime: "10:00", capacity: 1, location: "المكتب" }, today)).ok).toBe(true);
    const [slot] = await listSlots();
    await addApplicant({ fullName: "حاجز1", kind: "employee" });
    await addApplicant({ fullName: "حاجز2", kind: "employee" });
    const p1 = await find("حاجز1"); const p2 = await find("حاجز2");
    expect((await bookAppointment(p1.id, slot.id, today)).ok).toBe(true);
    expect((await find("حاجز1")).status).toBe("selected");
    expect((await bookAppointment(p1.id, slot.id, today)).ok).toBe(false);
    expect((await bookAppointment(p2.id, slot.id, today)).ok).toBe(false);
    expect((await listSlots())[0].booked).toBe(1);
    const [ap] = await listAppointments();
    await cancelAppointment(ap.id);
    expect(await listAppointments()).toEqual([]);
    expect((await bookAppointment(p2.id, slot.id, today)).ok).toBe(true);
    expect((await bookAppointment(p1.id, slot.id, "2026-12-09")).ok).toBe(false);
    setSessionOverride(s(b));
    expect(await listSlots()).toEqual([]);
    expect((await bookAppointment(p2.id, slot.id, today)).ok).toBe(false);
  });
  it("recording an interview completes the scheduled appointment", async () => {
    setSessionOverride(s(a));
    const p2 = await find("حاجز2");
    expect((await recordInterview({ applicantId: p2.id, result: "hold", ratings: {} })).ok).toBe(true);
    expect((await listAppointments())[0].status).toBe("done");
    expect((await listInterviews()).find((i) => i.name === "حاجز2")!.score).toBeNull();
  });
});

describe("company assignment", () => {
  it("only hired staff, only own companies", async () => {
    setSessionOverride(s(a));
    await addPartner({ name: "شركة العميل" });
    const [c] = await listPartners();
    expect((await assignPartner((await find("حاجز2")).id, c.id)).ok).toBe(false);
    const h = await find("مسار");
    expect((await assignPartner(h.id, c.id)).ok).toBe(false);
    const t = await find("بلا هوية");
    expect((await assignPartner(t.id, c.id)).ok).toBe(true);
    expect((await find("بلا هوية")).partnerName).toBe("شركة العميل");
    setSessionOverride(s(b));
    expect((await assignPartner(t.id, c.id)).ok).toBe(false);
  });
  it("editing without a type keeps the existing type and stores the job title", async () => {
    setSessionOverride(s(a));
    await addApplicant({ fullName: "مرشد قديم", kind: "guide", phone: "0502222222" });
    const g = await find("مرشد قديم");
    expect((await updateApplicant(g.id, { fullName: "مرشد قديم", phone: "0502222222", title: "مشرف ميدان" })).ok).toBe(true);
    const g2 = await find("مرشد قديم");
    expect(g2.kind).toBe("guide");
    expect((await getApplicantById(g.id))?.title).toBe("مشرف ميدان");
    await addApplicant({ fullName: "جديد بدون نوع", phone: "0503333333" });
    expect((await find("جديد بدون نوع")).kind).toBe("employee");
  });
});
