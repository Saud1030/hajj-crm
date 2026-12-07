import { Page, Table } from "@/components/ui";
import { uniformSummary } from "../actions";

export default async function UniformReport() {
  const rows = await uniformSummary();
  const sum = (k: "issued" | "returned" | "outstanding") => rows.reduce((a, r) => a + r[k], 0);
  return (
    <Page title="تقرير موحد">
      <Table head={["الصنف", "المقاس", "المسلّم", "المستلم", "المتبقي مع الأشخاص"]} rows={[...rows.map((r) => [r.item, r.size, r.issued, r.returned, r.outstanding]), [<b key="t">الإجمالي</b>, "", sum("issued"), sum("returned"), sum("outstanding")]]} />
    </Page>
  );
}
