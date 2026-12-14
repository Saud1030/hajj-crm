import { describe, it, expect } from "vitest";
import { filterApplicants } from "./applicant-filter";

const r = (fullName: string, partnerCompanyId: string | null, projectId: string | null, status = "new", kind = "employee") =>
  ({ fullName, phone: "0500000000", nationalId: null, kind, status, partnerCompanyId, projectId });
const rows = [r("أ", "c1", "p1"), r("ب", "c1", "p2", "accepted"), r("ج", "c2", "p1", "new", "guide"), r("د", null, null)];
describe("applicant filters", () => {
  it("filters by company, project, and combinations", () => {
    expect(filterApplicants(rows, { company: "c1" }).map((x) => x.fullName)).toEqual(["أ", "ب"]);
    expect(filterApplicants(rows, { project: "p1" }).map((x) => x.fullName)).toEqual(["أ", "ج"]);
    expect(filterApplicants(rows, { company: "c1", project: "p1" }).map((x) => x.fullName)).toEqual(["أ"]);
    expect(filterApplicants(rows, { company: "c1", status: "accepted" }).map((x) => x.fullName)).toEqual(["ب"]);
    expect(filterApplicants(rows, { company: "nope" })).toEqual([]);
    expect(filterApplicants(rows, {})).toHaveLength(4);
    expect(filterApplicants(rows, { q: "ج", kind: "guide" })).toHaveLength(1);
  });
});
