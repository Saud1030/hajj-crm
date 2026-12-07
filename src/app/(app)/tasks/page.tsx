import { Page, Card, Field, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listTasks, dueTasks, createTaskAction, completeTaskForm } from "./actions";

export default async function Tasks() {
  const [rows, due] = await Promise.all([listTasks(), dueTasks()]);
  return (
    <Page title="إدارة المهام">
      {due.length > 0 && <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-amber-900">تذكير: {due.length} مهمة حان موعد تذكيرها — {due.map((t) => t.title).join("، ")}</div>}
      <Card title="مهمة جديدة">
        <ActionForm action={createTaskAction}>
          <Field label="العنوان" name="title" required />
          <Field label="تاريخ الاستحقاق" name="dueDate" type="date" />
          <Field label="تاريخ التذكير" name="reminderAt" type="date" />
        </ActionForm>
      </Card>
      <Table head={["المهمة", "الاستحقاق", "التذكير", "الحالة"]} rows={rows.map((t) => [t.title, t.dueDate ?? "—", t.reminderAt ?? "—",
        t.status === "done" ? <Badge key="s" tone="green">منجزة</Badge> : <form key="s" action={completeTaskForm.bind(null, t.id)}><button className="text-[#3b4a7a] underline">إنجاز</button></form>])} />
    </Page>
  );
}
