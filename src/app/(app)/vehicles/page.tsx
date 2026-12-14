import { Page, Card, Field, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import { listVehicles, addVehicleAction, maintenanceForm } from "./actions";

export default async function Vehicles() {
  const rows = await listVehicles();
  return (
    <Page title="إضافة مركبة">
      <Card title="مركبة جديدة">
        <ActionForm action={addVehicleAction}>
          <Field label="رقم اللوحة" name="plate" required />
          <Field label="النوع (حافلة، كوستر...)" name="kind" required />
          <Field label="الموديل" name="model" />
          <Field label="سنة الصنع" name="year" />
        </ActionForm>
      </Card>
      <Table head={["اللوحة", "النوع", "الموديل", "السنة", "الحالة", "", ""]} rows={rows.map((v) => [v.plate, v.kind, v.model ?? "—", v.year ?? "—",
        v.status === "available" ? <Badge key="s" tone="green">متاحة</Badge> : v.status === "assigned" ? <Badge key="s" tone="amber">في العهدة</Badge> : <Badge key="s" tone="red">صيانة</Badge>,
        v.status === "available" ? <form key="m" action={maintenanceForm.bind(null, v.id, true)}><button className="text-[#3b4a7a] underline">إلى الصيانة</button></form>
          : v.status === "maintenance" ? <form key="m" action={maintenanceForm.bind(null, v.id, false)}><button className="text-[#3b4a7a] underline">إخراج من الصيانة</button></form> : "", <DeleteButton key="del" kind="vehicle" id={v.id} />])} />
    </Page>
  );
}
