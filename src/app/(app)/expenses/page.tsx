import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listProjects } from "../projects/actions";
import { listLookups } from "../settings/lookups/actions";
import { listExpenses, addExpenseAction } from "./actions";

export default async function Expenses() {
  const [rows, projs, cats] = await Promise.all([listExpenses(), listProjects(), listLookups("expense_category")]);
  return (
    <Page title="إدارة النفقات">
      <Card title="تسجيل مصروف">
        <ActionForm action={addExpenseAction}>
          <PersonSelect required={false} label="الشخص (اختياري)" />
          <SelectField label="المشروع (اختياري)" name="projectId" options={projs.map((p) => ({ value: p.id, label: p.name }))} />
          <Field label="المبلغ" name="amount" type="number" required />
          <Field label="التاريخ" name="date" type="date" required />
          <SelectField label="التصنيف" name="category" options={cats.map((c) => ({ value: c.name, label: c.name }))} />
          <Field label="الوصف" name="description" />
        </ActionForm>
      </Card>
      <Table head={["التاريخ", "المبلغ", "التصنيف", "الشخص", "المشروع", "الوصف", ""]} rows={rows.map((e) => [e.date, e.amount, e.category ?? "—", e.personName ?? "—", e.projectName ?? "—", e.description ?? "—", <DeleteButton key="del" kind="expense" id={e.id} />])} />
    </Page>
  );
}
