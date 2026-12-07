import { Page, Card, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listRequests, approveRequestAction, rejectRequest } from "./actions";

const when = (d: Date) => d.toLocaleDateString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh" });

export default async function RequestsPage() {
  const all = await listRequests();
  const pending = all.filter((r) => r.status === "pending");
  const done = all.filter((r) => r.status !== "pending");
  return (
    <Page title="طلبات الحسابات">
      {pending.length === 0 && <Card><p className="text-sm text-gray-600">لا توجد طلبات بانتظار الموافقة.</p></Card>}
      {pending.map((r) => (
        <Card key={r.id} title={`${r.name} — ${r.email}`}>
          <p className="text-sm text-gray-600">{r.phone ? `الجوال: ${r.phone} · ` : ""}تاريخ الطلب: {when(r.createdAt)}</p>
          <ActionForm action={approveRequestAction.bind(null, r.id)} submitLabel="موافقة وإنشاء الحساب">
            <SelectField label="الدور" name="role" required options={[{ value: "data_entry", label: "مدخل بيانات" }, { value: "admin", label: "مدير" }, { value: "field", label: "ميداني (موظف/مرشد)" }]} />
            <PersonSelect required={false} label="الشخص (للحساب الميداني فقط)" />
          </ActionForm>
          <form action={rejectRequest.bind(null, r.id)}><button className="text-red-700 underline text-sm">رفض الطلب</button></form>
        </Card>
      ))}
      {done.length > 0 && <Table head={["الاسم", "البريد", "التاريخ", "الحالة"]} rows={done.map((r) => [
        r.name, r.email, when(r.createdAt),
        r.status === "approved" ? <Badge key="s" tone="green">تمت الموافقة</Badge> : <Badge key="s" tone="red">مرفوض</Badge>,
      ])} />}
    </Page>
  );
}
