import { Page } from "@/components/ui";
import { dashboardStats } from "./dashboard-stats";

export default async function Dashboard() {
  const s = await dashboardStats();
  const cards = [["الموظفون", s.employees, "text-[#3b4a7a]"], ["المرشدون", s.guides, "text-[#3b4a7a]"], ["إقامات قاربت على الانتهاء", s.expiring, "text-amber-600"], ["إقامات منتهية", s.expired, "text-red-700"], ["مهام مفتوحة", s.openTasks, "text-[#3b4a7a]"]] as const;
  return (
    <Page title="لوحة القيادة">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([l, n, c]) => <div key={l} className="rounded-xl bg-white p-5 shadow-sm"><div className="text-sm text-gray-500">{l}</div><div className={`text-3xl font-semibold mt-1 ${c}`}>{n}</div></div>)}
      </div>
    </Page>
  );
}
