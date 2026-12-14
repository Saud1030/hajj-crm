import { Page, Card, Field, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import PhotoUpload from "@/components/PhotoUpload";
import { listContracts, addContractAction } from "./actions";

export default async function Contracts() {
  const rows = await listContracts();
  return (
    <Page title="إدارة الاتفاق">
      <Card title="اتفاق جديد">
        <ActionForm action={addContractAction}>
          <PersonSelect />
          <Field label="الراتب" name="salary" type="number" />
          <Field label="تاريخ البداية" name="startDate" type="date" required />
          <Field label="تاريخ النهاية" name="endDate" type="date" required />
          <PhotoUpload name="docUrl" label="صورة الاتفاق" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "البداية", "النهاية", "الراتب", "المستند", ""]} rows={rows.map((r) => [r.personName, r.startDate, r.endDate, r.salary ?? "—", r.docUrl ? <a key="d" href={r.docUrl} target="_blank" className="text-[#3b4a7a] underline">عرض</a> : "—", <DeleteButton key="del" kind="contract" id={r.id} />])} />
    </Page>
  );
}
