"use client";
import { useState } from "react";
import ActionForm, { type FormState } from "@/components/ActionForm";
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
          <p className="text-gray-700">من {a.start} إلى {a.end}{a.location ? ` · ${a.location}` : ""}</p>
        </div>
      ) : <p className="text-sm text-gray-600">ما انحجز لك موعد بعد. اختر موعداً مناسباً أو انتظر تواصلنا معك.</p>}
      {data.canChange && (data.slots.length > 0 ? (
        open ? (
          <ActionForm action={action} className="grid gap-3" submitLabel={a ? "تأكيد التغيير" : "تأكيد الحجز"} successMessage="تم، حدّث الصفحة لو ما ظهر الموعد الجديد">
            <label className="grid gap-1 text-sm"><span>الموعد الجديد</span>
              <select name="slotId" required className="rounded-xl border px-3 py-2">
                <option value="">— اختر —</option>
                {data.slots.map((s) => <option key={s.id} value={s.id}>{day(s.date)} · {s.start}–{s.end}{s.location ? ` · ${s.location}` : ""}</option>)}
              </select></label>
            <label className="grid gap-1 text-sm"><span>آخر 4 أرقام من جوالك (للتأكد)</span>
              <input name="last4" required inputMode="numeric" maxLength={4} dir="ltr" className="rounded-xl border px-3 py-2" /></label>
          </ActionForm>
        ) : <button type="button" onClick={() => setOpen(true)} className="rounded-xl bg-[#fc950a] px-4 py-2 text-sm font-medium text-white">{a ? "تغيير الموعد" : "احجز موعداً"}</button>
      ) : <p className="text-xs text-gray-500">ما فيه مواعيد متاحة حالياً.</p>)}
    </section>
  );
}
