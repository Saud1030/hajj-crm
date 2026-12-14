import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listDepartments, listOffices, addDepartmentAction, assignDepartmentAction, removeFromDepartmentForm } from "../org/actions";

export default async function Departments() {
  const [rows, offices] = await Promise.all([listDepartments(), listOffices()]);
  return (
    <Page title="الأقسام">
      <Card title="قسم جديد">
        <ActionForm action={addDepartmentAction}>
          <Field label="اسم القسم" name="name" required />
          <SelectField label="المكتب" name="officeId" options={[{ value: "", label: "—" }, ...offices.map((o) => ({ value: o.id, label: o.name }))]} />
          <PersonSelect name="headId" label="رئيس القسم" required={false} />
        </ActionForm>
      </Card>
      <Card title="إضافة شخص إلى قسم">
        <ActionForm action={assignDepartmentAction}>
          <PersonSelect />
          <SelectField label="القسم" name="departmentId" required options={rows.map((d) => ({ value: d.id, label: d.name }))} />
        </ActionForm>
      </Card>
      <Table head={["القسم", "المكتب", "الرئيس", "الأعضاء", ""]} rows={rows.map((d) => [d.name, d.office ?? "—", d.head ?? "—",
        d.members.length === 0 ? "—" : <ul key="m" className="space-y-1">{d.members.map((m) => <li key={m.id}>{m.name} <form className="inline" action={removeFromDepartmentForm.bind(null, m.id)}><button className="text-red-700 text-xs underline">إزالة</button></form></li>)}</ul>, <DeleteButton key="del" kind="department" id={d.id} />])} />
    </Page>
  );
}
