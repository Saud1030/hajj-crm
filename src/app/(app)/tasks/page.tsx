import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { todayInRiyadh, taskPhase, taskSpanDays } from "@/lib/expiry";
import { listTasks, dueTasks, listAssignees, createTaskAction, completeTaskForm } from "./actions";

export default async function Tasks() {
  const [rows, due, assignees] = await Promise.all([listTasks(), dueTasks(), listAssignees()]);
  const today = todayInRiyadh();
  return (
    <Page title="إدارة المهام">
      {due.length > 0 && <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-amber-900">تذكير: {due.length} مهمة حان موعد تذكيرها — {due.map((t) => t.title).join("، ")}</div>}
      <Card title="مهمة جديدة">
        <ActionForm action={createTaskAction}>
          <Field label="العنوان" name="title" required />
          <SelectField label="المسؤول" name="assigneeUserId" options={assignees.map((u) => ({ value: u.id, label: u.name }))} />
          <Field label="من تاريخ" name="startDate" type="date" />
          <Field label="إلى تاريخ" name="dueDate" type="date" />
          <Field label="تاريخ التذكير" name="reminderAt" type="date" />
          <Field label="الوصف" name="description" />
        </ActionForm>
      </Card>
      <Table head={["المهمة", "الوصف", "المسؤول", "من", "إلى", "المدة (أيام)", "المتبقي", "التذكير", "الحالة"]} rows={rows.map((t) => {
        const { phase, daysLeft } = taskPhase(t, today);
        return [
          t.title, t.description ?? "—", t.assigneeName ?? "—", t.startDate ?? "—", t.dueDate ?? "—", taskSpanDays(t.startDate, t.dueDate) ?? "—",
          phase === "done" || daysLeft === null ? "—" : daysLeft < 0 ? `متأخرة ${-daysLeft}` : String(daysLeft),
          t.reminderAt ?? "—",
          phase === "done" ? <Badge key="s" tone="green">منجزة</Badge>
            : <div key="s" className="flex items-center gap-2">
                {phase === "overdue" ? <Badge tone="red">متأخرة</Badge> : phase === "upcoming" ? <Badge tone="gray">لم تبدأ</Badge> : <Badge tone="amber">جارية</Badge>}
                <form action={completeTaskForm.bind(null, t.id)}><button className="text-[#3b4a7a] underline">إنجاز</button></form>
              </div>,
        ];
      })} />
    </Page>
  );
}
