import { Page, Card, Field, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import PhotoUpload from "@/components/PhotoUpload";
import { listResidencies, addResidencyAction } from "./actions";

const tone = { valid: "green", expiring: "amber", expired: "red" } as const;
const label = { valid: "سارية", expiring: "قاربت على الانتهاء", expired: "منتهية" } as const;

export default async function Residencies() {
  const rows = await listResidencies();
  return (
    <Page title="الإقامات والجهات الحكومية">
      <Card title="إضافة إقامة">
        <ActionForm action={addResidencyAction}>
          <PersonSelect />
          <Field label="رقم الإقامة" name="number" required />
          <Field label="تاريخ الانتهاء" name="expiryDate" type="date" required />
          <PhotoUpload name="docUrl" label="صورة الإقامة" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "رقم الإقامة", "الانتهاء", "الحالة", "المستند"]} rows={rows.map((r) => [
        r.personName, r.number, r.expiryDate, <Badge key="b" tone={tone[r.status]}>{label[r.status]}</Badge>,
        r.docUrl ? <a key="d" href={r.docUrl} target="_blank" className="text-[#3b4a7a] underline">عرض</a> : "—",
      ])} />
    </Page>
  );
}
