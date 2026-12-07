import { Page, Table } from "@/components/ui";
import { todayInRiyadh } from "@/lib/expiry";
import { listAbsent } from "../actions";

export default async function Absent() {
  const today = todayInRiyadh();
  const rows = await listAbsent(today);
  return (
    <Page title={`الغائبون اليوم (${rows.length})`}>
      <Table head={["الاسم", "النوع", "الجوال"]} rows={rows.map((p) => [p.fullName, p.kind === "guide" ? "مرشد" : "موظف", p.phone ?? "—"])} />
    </Page>
  );
}
