"use client";
import { useActionState } from "react";
import type { FormState } from "./ActionForm";

/** One-click send to everyone, with a confirmation first. */
export default function BroadcastButton({ action, count }: { action: (p: FormState) => Promise<FormState>; count: number }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} onSubmit={(e) => { if (!confirm(`إرسال الرسالة الآن إلى ${count} شخص؟`)) e.preventDefault(); }} className="flex flex-wrap items-center gap-3">
      <button disabled={pending} className="rounded-lg bg-green-700 px-5 py-2 text-white disabled:opacity-60">{pending ? "جارٍ الإرسال..." : `إرسال للجميع الآن (${count})`}</button>
      {state?.ok && <span className="text-sm text-green-700">{state.note}</span>}
      {state && !state.ok && <span className="text-sm text-red-700">{state.error}</span>}
    </form>
  );
}
