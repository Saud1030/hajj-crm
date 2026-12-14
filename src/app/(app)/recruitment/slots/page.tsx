import { Page, Card, Field, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import { fmt12 } from "@/lib/time12";
import ActionForm from "@/components/ActionForm";
import { listSlots, addSlotAction } from "../hiring";

export default async function Slots() {
  const rows = await listSlots();
  return (
    <Page title="فتحات موعد المقابلة">
      <Card title="فتحة جديدة">
        <ActionForm action={addSlotAction}>
          <Field label="التاريخ" name="date" type="date" required />
          <Field label="من" name="startTime" type="time" required />
          <Field label="إلى" name="endTime" type="time" required />
          <Field label="السعة (عدد المرشحين)" name="capacity" type="number" defaultValue="1" />
          <Field label="المكان" name="location" />
        </ActionForm>
      </Card>
      <Table head={["التاريخ", "من", "إلى", "المكان", "المحجوز", "السعة", ""]} rows={rows.map((x) => [x.date, fmt12(x.startTime), fmt12(x.endTime), x.location ?? "—", x.booked, x.booked >= x.capacity ? <Badge key="c" tone="red">{x.capacity} (ممتلئة)</Badge> : x.capacity, <DeleteButton key="del" kind="slot" id={x.id} />])} />
    </Page>
  );
}
