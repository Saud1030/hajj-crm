import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listHandovers, vehiclesByStatus, deliverAction, receiveAction } from "./actions";

export default async function Handovers() {
  const [rows, free, held] = await Promise.all([listHandovers(), vehiclesByStatus("available"), vehiclesByStatus("assigned")]);
  return (
    <Page title="التسليم والاستلام">
      <Card title="تسليم">
        <ActionForm action={deliverAction}>
          <PersonSelect />
          <SelectField label="المركبة (أو اتركها واكتب صنفاً)" name="vehicleId" options={[{ value: "", label: "—" }, ...free.map((v) => ({ value: v.id, label: `${v.plate} - ${v.kind}` }))]} />
          <Field label="صنف آخر (غير مركبة)" name="itemName" />
          <Field label="التاريخ" name="date" type="date" />
          <Field label="ملاحظات" name="notes" />
        </ActionForm>
      </Card>
      <Card title="استلام مركبة">
        <ActionForm action={receiveAction} submitLabel="تأكيد الاستلام">
          <SelectField label="المركبة" name="vehicleId" required options={held.map((v) => ({ value: v.id, label: `${v.plate} - ${v.kind} (بعهدة ${v.holder ?? "—"})` }))} />
          <Field label="التاريخ" name="date" type="date" />
          <Field label="ملاحظات (حالة المركبة)" name="notes" />
        </ActionForm>
      </Card>
      <Table head={["التاريخ", "العملية", "الشخص", "المركبة / الصنف", "ملاحظات", ""]} rows={rows.map((h) => [h.date,
        h.kind === "delivery" ? <Badge key="k" tone="amber">تسليم</Badge> : <Badge key="k" tone="green">استلام</Badge>,
        h.personName, h.plate ? `${h.plate} - ${h.vehicleKind}` : h.itemName ?? "—", h.notes ?? "—", <DeleteButton key="del" kind="handover" id={h.id} />])} />
    </Page>
  );
}
