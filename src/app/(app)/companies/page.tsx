import { Page, Card, Field, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import { listPartners, addPartnerAction } from "../org/actions";

export default async function Companies() {
  const rows = await listPartners();
  return (
    <Page title="الشركات">
      <Card title="شركة جديدة">
        <ActionForm action={addPartnerAction}>
          <Field label="اسم الشركة" name="name" required />
          <Field label="المسؤول" name="contactName" />
          <Field label="الجوال" name="phone" />
        </ActionForm>
      </Card>
      <Table head={["الشركة", "المسؤول", "الجوال", ""]} rows={rows.map((c) => [c.name, c.contactName ?? "—", c.phone ?? "—", <DeleteButton key="del" kind="partnerCompany" id={c.id} />])} />
    </Page>
  );
}
