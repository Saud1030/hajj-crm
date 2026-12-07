import { Page, Card, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { STATUS_LABEL } from "@/lib/recruitment";
import { listApplicants, applyAction } from "../actions";
import { listVacancies } from "../hiring";

export default async function Applications() {
  const [all, vacancies] = await Promise.all([listApplicants(), listVacancies()]);
  const open = vacancies.filter((v) => v.status === "open");
  const apps = all.filter((a) => a.vacancyId);
  return (
    <Page title="طلبات العمل">
      <Card title="تقديم طلب على وظيفة">
        <ActionForm action={applyAction}>
          <SelectField label="المرشح" name="applicantId" required options={all.filter((a) => a.status === "new" && !a.vacancyId).map((a) => ({ value: a.id, label: a.fullName }))} />
          <SelectField label="الوظيفة" name="vacancyId" required options={open.map((v) => ({ value: v.id, label: `${v.title} (${v.kind === "guide" ? "مرشد" : "موظف"})` }))} />
        </ActionForm>
      </Card>
      <Table head={["المرشح", "الوظيفة", "الحالة"]} rows={apps.map((a) => [a.fullName, a.vacancyTitle ?? "—", <Badge key="s" tone={a.status === "rejected" ? "red" : "gray"}>{STATUS_LABEL[a.status]}</Badge>])} />
    </Page>
  );
}
