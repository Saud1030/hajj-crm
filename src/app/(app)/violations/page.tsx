import { hasRole } from "@/lib/roles";
import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { getSession } from "@/lib/session";
import { listFineTypes } from "./types/actions";
import { listViolations, addViolationAction, deleteViolation } from "./actions";

export default async function Violations() {
  const [rows, s, types] = await Promise.all([listViolations(), getSession(), listFineTypes()]);
  return (
    <Page title="المخالفات والجزاءات">
      <Card title="تسجيل مخالفة">
        <ActionForm action={addViolationAction}>
          <PersonSelect />
          <SelectField label="نوع الغرامة" name="fineTypeId" options={types.map((t) => ({ value: t.id, label: `${t.name} (${t.defaultAmount})` }))} />
          <Field label="التاريخ" name="date" type="date" required />
          <Field label="الوصف" name="description" required />
          <Field label="قيمة الجزاء (فارغ = المبلغ الافتراضي)" name="penaltyAmount" type="number" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "التاريخ", "النوع", "الوصف", "الجزاء", ""]} rows={rows.map((v) => [v.personName, v.date, v.fineTypeName ?? "—", v.description, v.penaltyAmount, (!!s && hasRole(s, "admin")) ? <form key="d" action={deleteViolation.bind(null, v.id)}><button className="text-red-700 underline">حذف</button></form> : ""])} />
    </Page>
  );
}
