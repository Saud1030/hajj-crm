import { Page, Card, Field, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { requireRole } from "@/lib/guard";
import { listFineTypes, addFineTypeAction, deleteFineType } from "./actions";

export default async function FineTypes() {
  await requireRole("admin");
  const rows = await listFineTypes();
  return (
    <Page title="أنواع الغرامات">
      <Card title="نوع جديد">
        <ActionForm action={addFineTypeAction}><Field label="الاسم" name="name" required /><Field label="المبلغ الافتراضي" name="defaultAmount" type="number" /></ActionForm>
      </Card>
      <Table head={["النوع", "المبلغ الافتراضي", ""]} rows={rows.map((t) => [t.name, t.defaultAmount, <form key="d" action={deleteFineType.bind(null, t.id)}><button className="text-red-700 underline">حذف</button></form>])} />
    </Page>
  );
}
