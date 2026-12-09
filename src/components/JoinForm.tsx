"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { FormState } from "./ActionForm";

/** Mobile-first public registration form shell with a full-width submit button. */
export default function JoinForm({ action, children, submitLabel }: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>; children: React.ReactNode; submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const router = useRouter();
  useEffect(() => { if (state?.ok && state.cardId) router.push(`/card/${state.cardId}?new=1`); }, [state, router]);
  if (state?.ok) return (
    <div className="grid place-items-center gap-3 py-10 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-4xl" aria-hidden>✅</span>
      <h2 className="text-xl font-semibold text-[#260b14]">تم استلام بياناتك</h2>
      <p className="max-w-xs text-sm text-gray-600">شكراً لك، سيتواصل معك فريق مايتي هاندز قريباً.</p>
      {state.cardId && <a href={`/card/${state.cardId}?new=1`} className="rounded-2xl bg-[#fc950a] px-6 py-3 font-semibold text-[#260b14]">عرض بطاقتك</a>}
    </div>
  );
  return (
    <form action={formAction} className="grid gap-6">
      {children}
      {state && !state.ok && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="h-14 w-full rounded-2xl bg-[#fc950a] text-lg font-semibold text-[#260b14] shadow-lg shadow-[#fc950a]/30 transition active:scale-[.99] disabled:opacity-60">
        {pending ? "جارٍ الإرسال..." : submitLabel}
      </button>
    </form>
  );
}
