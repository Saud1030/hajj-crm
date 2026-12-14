import { Page, Card, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import ResidencyFields from "@/components/ResidencyFields";
import { listResidencies, addResidencyAction, listPeopleForResidency } from "./actions";

const tone = { valid: "green", expiring: "amber", expired: "red" } as const;
const label = { valid: "سارية", expiring: "قاربت على الانتهاء", expired: "منتهية" } as const;

export default async function Residencies({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const [all, people] = await Promise.all([listResidencies(), listPeopleForResidency()]);
  const rows = f === "expiring" || f === "expired" ? all.filter((r) => r.status === f) : all;
  return (
    <Page title={f === "expiring" ? "إقامات قاربت على الانتهاء" : f === "expired" ? "إقامات منتهية" : "الإقامات والجهات الحكومية"}>
      {(f === "expiring" || f === "expired") && <a href="/residencies" className="text-sm text-[#3b4a7a] underline">عرض كل الإقامات</a>}
      <Card title="إضافة إقامة">
        <ActionForm action={addResidencyAction}>
          <ResidencyFields people={people} />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "رقم الإقامة", "الانتهاء", "الحالة", "المستند", ""]} rows={rows.map((r) => [
        r.personName, r.number, r.expiryDate, <Badge key="b" tone={tone[r.status]}>{label[r.status]}</Badge>,
        r.docUrl ? <a key="d" href={r.docUrl} target="_blank" className="text-[#3b4a7a] underline">عرض</a> : "—",
        <DeleteButton key="del" kind="residency" id={r.id} />,
      ])} />
    </Page>
  );
}
