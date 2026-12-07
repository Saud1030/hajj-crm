import { Page, Card, SelectField, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listApplicants, assignPartnerAction } from "../actions";
import { listPartners } from "../../org/actions";

export default async function AssignCompany() {
  const [all, partners] = await Promise.all([listApplicants(), listPartners()]);
  const staff = all.filter((a) => a.status === "hired");
  return (
    <Page title="تعيين الشركة">
      <Card title="تعيين موظف على شركة">
        <ActionForm action={assignPartnerAction}>
          <SelectField label="الموظف" name="applicantId" required options={staff.map((a) => ({ value: a.id, label: a.fullName }))} />
          <SelectField label="الشركة" name="partnerCompanyId" required options={partners.map((c) => ({ value: c.id, label: c.name }))} />
        </ActionForm>
      </Card>
      <Table head={["الموظف", "الشركة"]} rows={staff.map((a) => [a.fullName, a.partnerName ?? "—"])} />
    </Page>
  );
}
