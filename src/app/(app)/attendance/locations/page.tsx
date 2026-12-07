import { Page, Table } from "@/components/ui";
import { todayInRiyadh } from "@/lib/expiry";
import { locationSummary } from "../actions";

export default async function Locations() {
  const rows = await locationSummary(todayInRiyadh());
  return (
    <Page title="مراقبة الموقع">
      <Table head={["الموقع", "عدد الحاضرين اليوم"]} rows={rows.map((r) => [r.location, r.count])} />
    </Page>
  );
}
