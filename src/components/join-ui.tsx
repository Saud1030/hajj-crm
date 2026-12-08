import type { ReactNode } from "react";
import DigitInput from "./DigitInput";

const input = "h-12 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 text-base outline-none transition focus:border-[#fc950a] focus:ring-2 focus:ring-[#fc950a]/30";

export function JField({ label, name, required, type = "text", inputMode }: { label: string; name: string; required?: boolean; type?: string; inputMode?: "numeric" | "tel" | "text" }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm">
      <span className="font-medium text-[#260b14]">{label}{required && <span className="text-[#fc950a]"> *</span>}</span>
      {inputMode === "numeric" || inputMode === "tel"
        ? <DigitInput name={name} type={type} required={required} inputMode={inputMode} className={input} />
        : <input name={name} type={type} required={required} inputMode={inputMode} className={input} />}
    </label>
  );
}
export function JSelect({ label, name, options, required }: { label: string; name: string; options: { value: string; label: string }[]; required?: boolean }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm">
      <span className="font-medium text-[#260b14]">{label}{required && <span className="text-[#fc950a]"> *</span>}</span>
      <select name={name} required={required} defaultValue="" className={input}>
        <option value="">— اختر —</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
export function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold text-[#260b14]">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#fc950a] text-sm text-[#260b14]">{n}</span>{title}
      </h2>
      {children}
    </section>
  );
}
