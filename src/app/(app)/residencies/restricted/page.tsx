import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listRestricted, listUnrestricted, restrictResidencyAction, liftRestriction } from "../actions";

export default async function Restricted() {
  const [rows, open] = await Promise.all([listRestricted(), listUnrestricted()]);
  return (
    <Page title="إقامة مقيدة من قبل الحكومة">
      <Card title="تسجيل تقييد">
        <ActionForm action={restrictResidencyAction}>
          <SelectField label="الإقامة" name="residencyId" required options={open.map((r) => ({ value: r.id, label: `${r.personName} - ${r.number}` }))} />
          <Field label="سبب التقييد" name="reason" required />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "رقم الإقامة", "تاريخ التقييد", "السبب", ""]} rows={rows.map((r) => [r.personName, r.number, r.restrictedAt ?? "—", <Badge key="b" tone="red">{r.reason}</Badge>, <form key="l" action={liftRestriction.bind(null, r.id)}><button className="text-[#3b4a7a] underline">رفع التقييد</button></form>])} />
    </Page>
  );
}
