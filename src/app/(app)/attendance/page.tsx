import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listProjects } from "../projects/actions";
import { listAttendance, recordAttendanceAction, getAttendanceRules, saveAttendanceRulesAction, saveProjectRulesForm } from "./actions";
import { lateMinutes, lastThreeDays, rulesFor } from "@/lib/lateness";
import { todayInRiyadh } from "@/lib/expiry";

const t = (d: Date | null) => (d ? new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(d) : "—");

export default async function Attendance({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const today = todayInRiyadh();
  const { date = today } = await searchParams;
  const days = lastThreeDays(today);
  const [recent, other, projs, { base: rules, byProject }] = await Promise.all([listAttendance({ from: days[2], to: days[0] }), days.includes(date) ? Promise.resolve([]) : listAttendance({ date }), listProjects(), getAttendanceRules()]);
  const LABEL = ["اليوم", "أمس", "قبل أمس"];
  const sections = [...days.map((d, i) => ({ d, title: `${LABEL[i]} (${d})`, rows: recent.filter((r) => r.workDate === d) })), ...(days.includes(date) ? [] : [{ d: date, title: date, rows: other }])];
  const table = (rows: typeof recent) => (
    <Table head={["الاسم", "المشروع", "الموقع", "الحضور", "الانصراف", "التأخير", ""]} rows={rows.map((r) => {
      const late = lateMinutes(r.checkIn, rulesFor(rules, byProject, r.projectId)); const red = late ? "font-semibold text-red-700" : "";
      return [<span key="n" className={red}>{r.personName}</span>, r.projectName ?? "—", r.location ?? "—", <span key="i" className={red}>{t(r.checkIn)}</span>, t(r.checkOut),
        late ? <span key="l" className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">متأخر {late} د</span> : "—", <DeleteButton key="del" kind="attendance" id={r.id} />];
    })} />
  );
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
      <Card title="وقت الدوام والتأخير">
        <p className="sm:col-span-2 mb-2 text-sm text-gray-600">من يحضر بعد وقت الدوام (وبعد المهلة) يظهر باللون الأحمر مع مدة التأخير، ويتسجّل حضوره عادي.</p>
        <ActionForm action={saveAttendanceRulesAction} resetOnSuccess={false}>
          <Field label="بداية الدوام" name="start" type="time" required defaultValue={rules.start} />
          <Field label="مهلة بالدقائق قبل احتساب التأخير" name="grace" type="number" defaultValue={String(rules.graceMin)} />
        </ActionForm>
        {projs.length > 0 && (
          <div className="sm:col-span-2 mt-4 grid gap-2">
            <h3 className="text-sm font-semibold text-[#3b4a7a]">وقت دوام خاص لكل مشروع (اتركه فاضي ليتبع الوقت العام)</h3>
            {projs.map((p) => { const o = byProject[p.id]; return (
              <form key={p.id} action={saveProjectRulesForm.bind(null, p.id)} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="w-40 font-medium">{p.name}</span>
                <input name="start" type="time" required defaultValue={o?.start ?? ""} className="rounded-lg border border-gray-300 px-2 py-1" />
                <input name="grace" type="number" min={0} max={240} defaultValue={o?.graceMin ?? 0} title="مهلة بالدقائق" className="w-20 rounded-lg border border-gray-300 px-2 py-1" />
                <button className="rounded-lg bg-[#3b4a7a] px-3 py-1 text-white">حفظ</button>
                {o ? <><button name="clear" value="1" formNoValidate className="text-red-700 underline">استخدام الوقت العام</button><span className="text-xs text-gray-500">خاص بهذا المشروع</span></> : <span className="text-xs text-gray-500">يتبع الوقت العام ({rules.start})</span>}
              </form>); })}
          </div>
        )}
      </Card>
      <form className="flex gap-3 items-end"><Field label="عرض يوم آخر" name="date" type="date" defaultValue={date} /><button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">عرض</button></form>
      <form action="/api/export/attendance" className="flex flex-wrap items-end gap-3"><Field label="تصدير من" name="from" type="date" required defaultValue={date} /><Field label="إلى" name="to" type="date" defaultValue={date} /><button className="rounded-lg border border-[#3b4a7a] px-5 py-2 text-[#3b4a7a]">تصدير فترة Excel</button></form>
      {sections.map((x) => {
        const lateCount = x.rows.filter((r) => lateMinutes(r.checkIn, rulesFor(rules, byProject, r.projectId))).length;
        return <section key={x.d} className="grid gap-2"><h2 className="font-semibold text-[#3b4a7a]">{x.title} · {x.rows.length} حاضر{lateCount ? <span className="mr-2 text-red-700">· {lateCount} متأخر</span> : ""}</h2>{table(x.rows)}</section>;
      })}
    </Page>
  );
}
