"use client";
import { useActionState } from "react";
import { applicantLoginAction, type OtpState } from "./actions";

const input = "w-full rounded-lg border border-gray-300 px-3 py-2 text-center text-lg tracking-widest";

export default function OtpForm() {
  const [state, action, pending] = useActionState<OtpState, FormData>(applicantLoginAction, { step: "id" });
  const code = state.step === "code";
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="step" value={state.step} />
      {code ? (
        <>
          <input type="hidden" name="nationalId" value={state.nationalId} />
          {state.demoCode
            ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-center text-sm text-amber-800">وضع تجريبي، رمزك: <b dir="ltr">{state.demoCode}</b></p>
            : <p className="text-center text-sm text-gray-600">لو رقم الهوية مسجّل، بيوصلك رمز على واتساب رقم جوالك.</p>}
          <label className="grid gap-1 text-sm">رمز التحقق<input key="code" name="code" inputMode="numeric" autoComplete="one-time-code" required className={input} dir="ltr" /></label>
        </>
      ) : (
        <label className="grid gap-1 text-sm">رقم الهوية أو الإقامة<input key="id" name="nationalId" inputMode="numeric" required className={input} dir="ltr" /></label>
      )}
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white disabled:opacity-60">{pending ? "لحظة..." : code ? "دخول" : "أرسل الرمز"}</button>
      {code && <a href="/applicant" className="text-center text-sm text-[#3b4a7a] underline">تغيير رقم الهوية أو طلب رمز جديد</a>}
    </form>
  );
}
