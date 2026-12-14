import { getWaConfig } from "./whatsapp";
import { Page, Card, Field, SelectField } from "@/components/ui";
import { STATUS_LABEL } from "@/lib/recruitment";
import { listApplicants } from "./actions";
import ApplicantTable from "./ApplicantTable";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string; status?: string }> }) {
  const f = await searchParams;
  const q = (f.q ?? "").trim().toLowerCase();
  const rows = (await listApplicants()).filter((a) =>
    (!q || [a.fullName, a.phone, a.nationalId].some((v) => v?.toLowerCase().includes(q))) && (!f.kind || a.kind === f.kind) && (!f.status || a.status === f.status));
  return (
    <Page title="بحث">
      <Card>
        <form className="grid gap-3 sm:grid-cols-4 items-end">
          <Field label="الاسم أو الجوال أو الهوية" name="q" defaultValue={f.q} />
          <SelectField label="النوع" name="kind" defaultValue={f.kind} options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
          <SelectField label="الحالة" name="status" defaultValue={f.status} options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))} />
          <button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">بحث</button>
        </form>
      </Card>
      <ApplicantTable rows={rows} wa={await getWaConfig()} />
    </Page>
  );
}
