export type ApplicantFilter = { q?: string; kind?: string; status?: string; company?: string; project?: string };
type R = { fullName: string; phone: string | null; nationalId: string | null; kind: string; status: string; partnerCompanyId: string | null; projectId?: string | null };
/** Search box plus type / status / company / project filters shared by the applicant lists. */
export function filterApplicants<T extends R>(rows: T[], f: ApplicantFilter): T[] {
  const q = (f.q ?? "").trim().toLowerCase();
  return rows.filter((a) =>
    (!q || [a.fullName, a.phone, a.nationalId].some((v) => v?.toLowerCase().includes(q))) &&
    (!f.kind || a.kind === f.kind) && (!f.status || a.status === f.status) &&
    (!f.company || a.partnerCompanyId === f.company) && (!f.project || a.projectId === f.project));
}
