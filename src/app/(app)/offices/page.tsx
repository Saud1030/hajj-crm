import { Page, Card, Field, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listOffices, addOfficeAction } from "../org/actions";

export default async function Offices() {
  const rows = await listOffices();
  return (
    <Page title="مكتب الشركة">
      <Card title="مكتب جديد">
        <ActionForm action={addOfficeAction}>
          <Field label="اسم المكتب" name="name" required />
          <Field label="المدينة" name="city" />
          <Field label="العنوان" name="address" />
          <Field label="الجوال" name="phone" />
          <PersonSelect name="managerId" label="مدير المكتب" required={false} />
        </ActionForm>
      </Card>
      <Table head={["المكتب", "المدينة", "العنوان", "الجوال", "المدير", ""]} rows={rows.map((o) => [o.name, o.city ?? "—", o.address ?? "—", o.phone ?? "—", o.manager ?? "—", <DeleteButton key="del" kind="office" id={o.id} />])} />
    </Page>
  );
}
