import { Page, Card, Field, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { getSession } from "@/lib/session";
import { listViolations, addViolationAction, deleteViolation } from "./actions";

export default async function Violations() {
  const [rows, s] = await Promise.all([listViolations(), getSession()]);
  return (
    <Page title="المخالفات والجزاءات">
      <Card title="تسجيل مخالفة">
        <ActionForm action={addViolationAction}>
          <PersonSelect />
          <Field label="التاريخ" name="date" type="date" required />
          <Field label="الوصف" name="description" required />
          <Field label="قيمة الجزاء" name="penaltyAmount" type="number" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "التاريخ", "الوصف", "الجزاء", ""]} rows={rows.map((v) => [v.personName, v.date, v.description, v.penaltyAmount, s?.role === "admin" ? <form key="d" action={deleteViolation.bind(null, v.id)}><button className="text-red-700 underline">حذف</button></form> : ""])} />
    </Page>
  );
}
