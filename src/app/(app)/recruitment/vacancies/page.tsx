import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import { listVacancies, addVacancyAction, vacancyStatusForm } from "../hiring";

export default async function Vacancies() {
  const rows = await listVacancies();
  return (
    <Page title="الوظائف الشاغرة">
      <Card title="وظيفة جديدة">
        <ActionForm action={addVacancyAction}>
          <Field label="المسمى الوظيفي" name="title" required />
          <SelectField label="النوع" name="kind" required options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
          <Field label="المدينة" name="city" />
          <Field label="عدد الوظائف" name="positions" type="number" defaultValue="1" />
        </ActionForm>
      </Card>
      <Table head={["الوظيفة", "النوع", "المدينة", "المطلوب", "تم التوظيف", "الطلبات", "الحالة", "", ""]} rows={rows.map((v) => [v.title, v.kind === "guide" ? "مرشد" : "موظف", v.city ?? "—", v.positions, v.filled, v.applications,
        v.status === "open" ? <Badge key="s" tone="green">مفتوحة</Badge> : <Badge key="s" tone="gray">مغلقة</Badge>,
        <form key="t" action={vacancyStatusForm.bind(null, v.id, v.status === "open" ? "closed" : "open")}><button className="text-[#3b4a7a] underline">{v.status === "open" ? "إغلاق" : "فتح"}</button></form>, <DeleteButton key="del" kind="vacancy" id={v.id} />])} />
    </Page>
  );
}
