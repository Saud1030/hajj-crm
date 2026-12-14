import { Page, Card, Field, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listEmergencies, addEmergencyAction, closeEmergency } from "./actions";

export default async function Emergencies() {
  const rows = await listEmergencies();
  return (
    <Page title="حالة طوارئ">
      <Card title="تسجيل حالة">
        <ActionForm action={addEmergencyAction}>
          <PersonSelect />
          <Field label="النوع (إصابة، فقدان، حادث...)" name="type" required />
          <Field label="التاريخ" name="date" type="date" required />
          <Field label="الوصف" name="description" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "النوع", "التاريخ", "الوصف", "الحالة", "", ""]} rows={rows.map((r) => [
        r.personName, r.type, r.date, r.description ?? "—",
        <Badge key="b" tone={r.status === "open" ? "red" : "green"}>{r.status === "open" ? "مفتوحة" : "مغلقة"}</Badge>,
        r.status === "open" ? <form key="c" action={closeEmergency.bind(null, r.id)}><button className="text-[#3b4a7a] underline">إغلاق</button></form> : "",
        <DeleteButton key="del" kind="emergency" id={r.id} />,
      ])} />
    </Page>
  );
}
