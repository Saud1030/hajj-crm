import { Page } from "@/components/ui";
import { todayInRiyadh } from "@/lib/expiry";
import { listAbsentGrouped } from "../actions";

export default async function Absent() {
  const { groups, total } = await listAbsentGrouped(todayInRiyadh());
  return (
    <Page title={`الغائبون اليوم (${total})`}>
      {groups.length === 0 && <div className="rounded-xl bg-white p-6 text-center text-gray-500 shadow-sm">ما فيه غائبين اليوم 🎉</div>}
      {groups.map((g) => {
        const n = g.projects.reduce((t, p) => t + p.people.length, 0);
        return (
          <section key={g.company} className="overflow-hidden rounded-xl bg-white shadow-sm">
            <header className="flex items-center justify-between bg-[#3b4a7a] px-4 py-3 text-white">
              <h2 className="font-semibold">🏢 {g.company}</h2>
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-sm">{n}</span>
            </header>
            {g.projects.map((pr) => (
              <div key={pr.project} className="border-t border-gray-100">
                <div className="flex items-center justify-between bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700">
                  <span>📌 {pr.project}</span><span className="text-xs text-gray-500">{pr.people.length}</span>
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    {pr.people.map((p) => (
                      <tr key={p.id} className="border-t border-gray-100">
                        <td className="px-4 py-2">{p.fullName}</td>
                        <td className="px-4 py-2 text-gray-500">{p.kind === "guide" ? "مرشد" : "موظف"}</td>
                        <td className="px-4 py-2 text-gray-500" dir="ltr">{p.phone ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>
        );
      })}
    </Page>
  );
}
