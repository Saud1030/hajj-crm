import { filterApplicants, type ApplicantFilter } from "@/lib/applicant-filter";
import CompanyProjectFilter from "./CompanyProjectFilter";
import { getWaConfig } from "./whatsapp";
import { Page, Card, Field, SelectField } from "@/components/ui";
import { STATUS_LABEL } from "@/lib/recruitment";
import { listApplicants } from "./actions";
import ApplicantTable from "./ApplicantTable";

export default async function Search({ searchParams }: { searchParams: Promise<ApplicantFilter> }) {
  const f = await searchParams;
  const rows = filterApplicants(await listApplicants(), f);
  return (
    <Page title="بحث">
      <Card>
        <form className="grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="الاسم أو الجوال أو الهوية" name="q" defaultValue={f.q} />
          <SelectField label="النوع" name="kind" defaultValue={f.kind} options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
          <SelectField label="الحالة" name="status" defaultValue={f.status} options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))} />
          <CompanyProjectFilter company={f.company} project={f.project} />
          <button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">بحث</button>
        </form>
      </Card>
      <ApplicantTable rows={rows} wa={await getWaConfig()} />
    </Page>
  );
}
