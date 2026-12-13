import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { todayInRiyadh, taskPhase, taskSpanDays } from "@/lib/expiry";
import { listTasks, dueTasks, listAssignees, createTaskAction, completeTaskForm, deleteTaskForm, deleteDoneTasksForm } from "./actions";

export default async function Tasks({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const [all, due, assignees] = await Promise.all([listTasks(), dueTasks(), listAssignees()]);
  const rows = f === "open" ? all.filter((t) => t.status === "open") : all;
  const today = todayInRiyadh();
  return (
    <Page title={f === "open" ? "المهام المفتوحة" : "إدارة المهام"}>
      {f === "open" && <a href="/tasks" className="text-sm text-[#3b4a7a] underline">عرض كل المهام</a>}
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
      {all.some((t) => t.status === "done") && (
        <form action={deleteDoneTasksForm}><button className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700">حذف كل المهام المنجزة</button></form>
      )}
      <Table head={["المهمة", "الوصف", "المسؤول", "من", "إلى", "المدة (أيام)", "المتبقي", "التذكير", "الحالة"]} rows={rows.map((t) => {
        const { phase, daysLeft } = taskPhase(t, today);
        return [
          t.title, t.description ?? "—", t.assigneeName ?? "—", t.startDate ?? "—", t.dueDate ?? "—", taskSpanDays(t.startDate, t.dueDate) ?? "—",
          phase === "done" || daysLeft === null ? "—" : daysLeft < 0 ? `متأخرة ${-daysLeft}` : String(daysLeft),
          t.reminderAt ?? "—",
          phase === "done" ? <div key="s" className="flex items-center gap-2"><Badge tone="green">منجزة</Badge><form action={deleteTaskForm.bind(null, t.id)}><button className="text-red-600 underline">حذف</button></form></div>
            : <div key="s" className="flex items-center gap-2">
                {phase === "overdue" ? <Badge tone="red">متأخرة</Badge> : phase === "upcoming" ? <Badge tone="gray">لم تبدأ</Badge> : <Badge tone="amber">جارية</Badge>}
                <form action={completeTaskForm.bind(null, t.id)}><button className="text-[#3b4a7a] underline">إنجاز</button></form>
              </div>,
        ];
      })} />
    </Page>
  );
}
