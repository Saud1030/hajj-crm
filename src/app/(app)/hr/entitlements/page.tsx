import { Page, Card, Field, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listEntitlements, addEntitlementAction } from "./actions";

export default async function Entitlements() {
  const rows = await listEntitlements();
  return (
    <Page title="حقوق التعيين">
      <Card title="إضافة حق">
        <ActionForm action={addEntitlementAction}>
          <PersonSelect />
          <Field label="البند (سكن، مواصلات، تذكرة...)" name="item" required />
          <Field label="المبلغ" name="amount" type="number" />
          <Field label="ملاحظات" name="notes" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "البند", "المبلغ", "ملاحظات", ""]} rows={rows.map((r) => [r.personName, r.item, r.amount ?? "—", r.notes ?? "—", <DeleteButton key="del" kind="entitlement" id={r.id} />])} />
    </Page>
  );
}
