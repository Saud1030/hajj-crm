import { getWaConfig } from "../../whatsapp";
import { notFound } from "next/navigation";
import { Page } from "@/components/ui";
import { VIEWS } from "@/lib/recruitment";
import { listApplicants } from "../../actions";
import ApplicantTable from "../../ApplicantTable";

export default async function View({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  const v = Object.hasOwn(VIEWS, view) ? VIEWS[view] : null;
  if (!v) notFound();
  const rows = (await listApplicants()).filter(v.match);
  return (
    <Page title={v.label}>
      <ApplicantTable rows={rows} wa={await getWaConfig()} />
    </Page>
  );
}
