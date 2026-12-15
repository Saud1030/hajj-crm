"use client";
import { useActionState, useRef, useEffect } from "react";

export type FormState = { ok: boolean; error?: string; cardId?: string; note?: string } | null;

export default function ActionForm({
  action, children, submitLabel = "حفظ", resetOnSuccess = true, className = "", successMessage = "تم الحفظ",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode; submitLabel?: string; resetOnSuccess?: boolean; className?: string; successMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnSuccess) ref.current?.reset(); }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className || "grid gap-3 sm:grid-cols-2"}>
      {children}
      <div className="sm:col-span-2 flex items-center gap-3">
        <button disabled={pending} className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white disabled:opacity-60">{pending ? "جارٍ الحفظ..." : submitLabel}</button>
        {state?.ok && <span className="text-green-700 text-sm">{state.note ?? successMessage}</span>}
        {state && !state.ok && <span className="text-red-700 text-sm">{state.error}</span>}
      </div>
    </form>
  );
}
