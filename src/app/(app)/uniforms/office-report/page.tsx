import Link from "next/link";
import { Page } from "@/components/ui";
import PrintButton from "@/components/PrintButton";
import { uniformOfficeReport } from "../actions";

export default async function OfficeReport() {
  const groups = await uniformOfficeReport();
  return (
    <Page title="تقرير الزي الرسمي" actions={<div className="flex gap-2 print:hidden"><PrintButton /><Link href="/uniforms" className="rounded-lg bg-sky-500 px-4 py-2 text-white">العودة</Link></div>}>
      <div className="rounded-xl bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-emerald-700"><th className="p-3 text-right font-medium w-1/4">التسمية</th><th className="p-3 text-right font-medium">مطلوب ، مطبوع الزي الرسمي</th></tr></thead>
          <tbody>
            {groups.length === 0 && <tr><td colSpan={2} className="p-6 text-center text-gray-400">لا توجد بيانات</td></tr>}
            {groups.map((g) => (
              <tr key={g.title} className="border-t align-middle">
                <td className="p-3">{g.title}</td>
                <td className="p-3">
                  <ul className="space-y-2">
                    {g.rows.map((r) => (
                      <li key={r.size} className="grid grid-cols-2 gap-4 border-b border-gray-400 pb-1">
                        <span className="font-medium text-emerald-800">{r.label}</span>
                        <span className="text-red-600 font-medium">مطلوب = {r.required}، مطبوع = {r.printed}</span>
                      </li>
                    ))}
                    <li className="grid grid-cols-2 gap-4 border-b border-gray-400 pb-1">
                      <span className="font-medium text-purple-800">المجموع</span>
                      <span className="text-purple-800 font-medium">مطلوب = {g.required}، مطبوع = {g.printed}</span>
                    </li>
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
