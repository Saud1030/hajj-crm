import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listApplicants, addApplicantAction, setApplicantStatus, convertApplicantAction } from "./actions";

const st = { new: ["gray", "جديد"], accepted: ["green", "مقبول"], rejected: ["red", "مرفوض"] } as const;

export default async function Recruitment() {
  const rows = await listApplicants();
  return (
    <Page title="التوظيف">
      <Card title="متقدم جديد">
        <ActionForm action={addApplicantAction}>
          <Field label="الاسم" name="fullName" required />
          <Field label="الجوال" name="phone" />
          <SelectField label="النوع" name="kind" required options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "الجوال", "النوع", "الحالة", "إجراء"]} rows={rows.map((a) => [
        a.fullName, a.phone ?? "—", a.kind === "guide" ? "مرشد" : "موظف", <Badge key="b" tone={st[a.status][0]}>{st[a.status][1]}</Badge>,
        a.status === "new" ? (
          <div key="x" className="flex gap-3">
            <form action={setApplicantStatus.bind(null, a.id, "accepted")}><button className="text-green-700 underline">قبول</button></form>
            <form action={setApplicantStatus.bind(null, a.id, "rejected")}><button className="text-red-700 underline">رفض</button></form>
          </div>
        ) : a.status === "accepted" && !a.personId ? (
          <ActionForm key="x" action={convertApplicantAction.bind(null, a.id)} submitLabel="تحويل لموظف" className="flex items-end gap-2"><Field label="رقم الهوية" name="nationalId" required /></ActionForm>
        ) : a.personId ? "تم التحويل" : "—",
      ])} />
    </Page>
  );
}
