import type { ReactNode } from "react";

export function Page({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">{title}</h1>{actions}</div>
      {children}
    </div>
  );
}
export const Card = ({ children, title }: { children: ReactNode; title?: string }) => (
  <section className="rounded-xl bg-white p-5 shadow-sm space-y-3">{title && <h2 className="font-semibold">{title}</h2>}{children}</section>
);
export function Field({ label, name, type = "text", required, defaultValue, placeholder }: { label: string; name: string; type?: string; required?: boolean; defaultValue?: string; placeholder?: string }) {
  return (
    <label className="grid gap-1 text-sm"><span className="text-gray-600">{label}{required && " *"}</span>
      <input name={name} type={type} required={required} defaultValue={defaultValue} placeholder={placeholder} className="w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
  );
}
export function SelectField({ label, name, options, required, defaultValue }: { label: string; name: string; options: { value: string; label: string }[]; required?: boolean; defaultValue?: string }) {
  return (
    <label className="grid gap-1 text-sm"><span className="text-gray-600">{label}{required && " *"}</span>
      <select name={name} required={required} defaultValue={defaultValue ?? ""} className="rounded-lg border border-gray-300 px-3 py-2 bg-white">
        <option value="">— اختر —</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select></label>
  );
}
export function Table({ head, rows, compact }: { head: string[]; rows: ReactNode[][]; compact?: boolean }) {
  const pad = compact ? "px-2 py-1.5" : "p-3";
  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
      <table className={`w-full ${compact ? "text-xs" : "text-sm"}`}>
        <thead className="bg-gray-50 text-gray-600"><tr>{head.map((h, i) => <th key={i} className={`${pad} text-right font-medium`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="p-6 text-center text-gray-400">لا توجد بيانات</td></tr>}
          {rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className={pad}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
export const Badge = ({ tone, children }: { tone: "green" | "amber" | "red" | "gray"; children: ReactNode }) => {
  const c = { green: "bg-green-100 text-green-800", amber: "bg-amber-100 text-amber-800", red: "bg-red-100 text-red-800", gray: "bg-gray-100 text-gray-700" }[tone];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs ${c}`}>{children}</span>;
};
