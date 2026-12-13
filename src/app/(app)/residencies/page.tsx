import { Page, Card, Field, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import PhotoUpload from "@/components/PhotoUpload";
import { listResidencies, addResidencyAction } from "./actions";

const tone = { valid: "green", expiring: "amber", expired: "red" } as const;
const label = { valid: "سارية", expiring: "قاربت على الانتهاء", expired: "منتهية" } as const;

export default async function Residencies({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const all = await listResidencies();
  const rows = f === "expiring" || f === "expired" ? all.filter((r) => r.status === f) : all;
  return (
    <Page title={f === "expiring" ? "إقامات قاربت على الانتهاء" : f === "expired" ? "إقامات منتهية" : "الإقامات والجهات الحكومية"}>
      {(f === "expiring" || f === "expired") && <a href="/residencies" className="text-sm text-[#3b4a7a] underline">عرض كل الإقامات</a>}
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
