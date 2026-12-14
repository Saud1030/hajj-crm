import { getWaConfig } from "../../whatsapp";
import { notFound } from "next/navigation";
import { Page, Card } from "@/components/ui";
import { filterApplicants, type ApplicantFilter } from "@/lib/applicant-filter";
import CompanyProjectFilter from "../../CompanyProjectFilter";
import { VIEWS } from "@/lib/recruitment";
import { listApplicants } from "../../actions";
import ApplicantTable from "../../ApplicantTable";

export default async function View({ params, searchParams }: { params: Promise<{ view: string }>; searchParams: Promise<ApplicantFilter> }) {
  const { view } = await params;
  const f = await searchParams;
  const v = Object.hasOwn(VIEWS, view) ? VIEWS[view] : null;
  if (!v) notFound();
  const rows = filterApplicants((await listApplicants()).filter(v.match), f);
  return (
    <Page title={v.label}>
      <Card>
        <form className="grid items-end gap-3 sm:grid-cols-3">
          <CompanyProjectFilter company={f.company} project={f.project} />
          <button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">تصفية</button>
        </form>
      </Card>
      <ApplicantTable rows={rows} wa={await getWaConfig()} />
    </Page>
  );
}
