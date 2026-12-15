import { Page, Table } from "@/components/ui";
import { todayInRiyadh } from "@/lib/expiry";
import { locationSummary } from "../actions";

export default async function Locations() {
  const rows = await locationSummary(todayInRiyadh());
  return (
    <Page title="مراقبة الموقع">
      <Table head={["الموقع", "عدد الحاضرين اليوم"]} rows={rows.map((r) => { const g = /^GPS (-?[\d.]+), (-?[\d.]+)$/.exec(r.location); return [g ? <a key="l" dir="ltr" className="text-[#3b4a7a] underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps?q=${g[1]},${g[2]}`}>{r.location}</a> : r.location, r.count]; })} />
    </Page>
  );
}
