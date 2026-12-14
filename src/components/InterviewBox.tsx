"use client";
import { useState } from "react";
import ActionForm, { type FormState } from "@/components/ActionForm";
import { fmt12 } from "@/lib/time12";
import type { MyInterview } from "@/lib/selfbook";

const day = (d: string) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

export default function InterviewBox({ data, action }: { data: MyInterview; action: (p: FormState, fd: FormData) => Promise<FormState> }) {
  const [open, setOpen] = useState(false);
  const a = data.appointment;
  return (
    <section className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#fc950a]/30 print:hidden">
      <h2 className="font-semibold text-[#260b14]">موعد المقابلة</h2>
      {a ? (
        <div className="rounded-xl bg-amber-50 p-3 text-sm">
          <p className="font-medium">{day(a.date)}</p>
          <p className="text-gray-700">من {fmt12(a.start)} إلى {fmt12(a.end)}{a.location ? ` · ${a.location}` : ""}</p>
        </div>
      ) : <p className="text-sm text-gray-600">ما انحجز لك موعد بعد. اختر اليوم والساعة المناسبين لك.</p>}
      {data.canChange && (open ? (
        <ActionForm action={action} className="grid gap-3" submitLabel={a ? "تأكيد التغيير" : "تأكيد الحجز"} successMessage="تم حجز موعدك">
          <label className="grid gap-1 text-sm"><span>اليوم</span>
            <input name="date" type="date" required min={new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)} className="rounded-xl border px-3 py-2" /></label>
          <label className="grid gap-1 text-sm"><span>الساعة</span>
            <input name="time" type="time" required className="rounded-xl border px-3 py-2" /></label>
        </ActionForm>
      ) : <button type="button" onClick={() => setOpen(true)} className="rounded-xl bg-[#fc950a] px-4 py-2 text-sm font-medium text-white">{a ? "تغيير الموعد" : "احجز موعداً"}</button>)}
    </section>
  );
}
