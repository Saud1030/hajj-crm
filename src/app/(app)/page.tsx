import Link from "next/link";
import { Page } from "@/components/ui";
import Stars from "@/components/Stars";
import { getSession } from "@/lib/session";
import { canAccess, rolesOf, type Module } from "@/lib/roles";
import { dashboardStats } from "./dashboard-stats";
import { companyAverage } from "./evaluations/actions";

export default async function Dashboard() {
  const [s, sess] = await Promise.all([dashboardStats(), getSession()]);
  const ev = sess && canAccess(rolesOf(sess), "hr", "r") ? await companyAverage() : null;
  const cards: { label: string; value: React.ReactNode; color: string; href: string; module: Module }[] = [
    { label: "الموظفون", value: s.employees, color: "text-[#3b4a7a]", href: "/people?kind=employee", module: "hr" },
    { label: "المرشدون", value: s.guides, color: "text-[#3b4a7a]", href: "/people?kind=guide", module: "hr" },
    { label: "إقامات قاربت على الانتهاء", value: s.expiring, color: "text-amber-600", href: "/residencies?f=expiring", module: "residencies" },
    { label: "إقامات منتهية", value: s.expired, color: "text-red-700", href: "/residencies?f=expired", module: "residencies" },
    { label: "مهام مفتوحة", value: s.openTasks, color: "text-[#3b4a7a]", href: "/tasks?f=open", module: "tasks" },
    ...(ev ? [{ label: `متوسط تقييم الموظفين (${ev.count})`, value: ev.count ? <span className="text-2xl"><Stars v={ev.avg} /></span> : "—", color: "text-[#3b4a7a]", href: "/evaluations", module: "hr" as Module }] : []),
  ];
  return (
    <Page title="لوحة القيادة">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {cards.map((c) => {
          const body = <><div className="text-sm text-gray-500">{c.label}</div><div className={`mt-1 text-3xl font-semibold ${c.color}`}>{c.value}</div></>;
          const cls = "block rounded-xl bg-white p-5 shadow-sm";
          return sess && canAccess(rolesOf(sess), c.module, "r")
            ? <Link key={c.label} href={c.href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3b4a7a]`}>{body}</Link>
            : <div key={c.label} className={cls}>{body}</div>;
        })}
      </div>
    </Page>
  );
}
