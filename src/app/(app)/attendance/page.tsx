import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listProjects } from "../projects/actions";
import { listAttendance, recordAttendanceAction } from "./actions";
import { todayInRiyadh } from "@/lib/expiry";

const t = (d: Date | null) => (d ? new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(d) : "—");

export default async function Attendance({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date = todayInRiyadh() } = await searchParams;
  const [rows, projs] = await Promise.all([listAttendance({ date }), listProjects()]);
  return (
    <Page title="الحضور والموقع" actions={<a href={`/api/export/attendance?from=${date}`} className="rounded-lg border border-[#3b4a7a] px-4 py-2 text-[#3b4a7a]">تصدير يوم {date} Excel</a>}>
      <Card title="تسجيل حضور">
        <ActionForm action={recordAttendanceAction}>
          <PersonSelect />
          <SelectField label="المشروع" name="projectId" options={projs.map((p) => ({ value: p.id, label: p.name }))} />
          <Field label="التاريخ" name="workDate" type="date" required defaultValue={date} />
          <Field label="الحضور" name="checkIn" type="time" required />
          <Field label="الانصراف" name="checkOut" type="time" />
          <Field label="الموقع" name="location" />
        </ActionForm>
      </Card>
      <form className="flex gap-3 items-end"><Field label="عرض يوم" name="date" type="date" defaultValue={date} /><button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">عرض</button></form>
      <form action="/api/export/attendance" className="flex flex-wrap items-end gap-3"><Field label="تصدير من" name="from" type="date" required defaultValue={date} /><Field label="إلى" name="to" type="date" defaultValue={date} /><button className="rounded-lg border border-[#3b4a7a] px-5 py-2 text-[#3b4a7a]">تصدير فترة Excel</button></form>
      <Table head={["الاسم", "المشروع", "الموقع", "الحضور", "الانصراف", ""]} rows={rows.map((r) => [r.personName, r.projectName ?? "—", r.location ?? "—", t(r.checkIn), t(r.checkOut), <DeleteButton key="del" kind="attendance" id={r.id} />])} />
    </Page>
  );
}
