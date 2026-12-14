import { Page, Card, SelectField, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import { fmt12 } from "@/lib/time12";
import ActionForm from "@/components/ActionForm";
import { listApplicants } from "../actions";
import { listSlots, listAppointments, bookAction, cancelAppointmentForm } from "../hiring";
import { todayInRiyadh } from "@/lib/expiry";

export default async function Appointments() {
  const [people, slots, rows] = await Promise.all([listApplicants(), listSlots(), listAppointments()]);
  const today = todayInRiyadh();
  const free = slots.filter((x) => x.date >= today && x.booked < x.capacity);
  return (
    <Page title="موعد للمقابلة">
      <Card title="حجز موعد">
        <ActionForm action={bookAction}>
          <SelectField label="المرشح" name="applicantId" required options={people.filter((a) => ["new", "selected"].includes(a.status)).map((a) => ({ value: a.id, label: a.fullName }))} />
          <SelectField label="الفتحة" name="slotId" required options={free.map((x) => ({ value: x.id, label: `${x.date} ${fmt12(x.startTime)}-${fmt12(x.endTime)}${x.location ? ` (${x.location})` : ""}` }))} />
        </ActionForm>
      </Card>
      <Table head={["المرشح", "التاريخ", "الوقت", "المكان", "الحالة", "", ""]} rows={rows.map((r) => [r.name, r.date, `${fmt12(r.start)} - ${fmt12(r.end)}`, r.location ?? "—",
        r.status === "done" ? <Badge key="s" tone="green">تمت</Badge> : <Badge key="s" tone="amber">مجدولة</Badge>,
        r.status === "scheduled" ? <form key="c" action={cancelAppointmentForm.bind(null, r.id)}><button className="text-red-700 underline">إلغاء</button></form> : "", <DeleteButton key="del" kind="appointment" id={r.id} />])} />
    </Page>
  );
}
