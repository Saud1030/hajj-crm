"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** Asks for confirmation, runs the delete action, and shows its error if it refuses. */
export default function DeleteUserButton({ action, name, redirectTo }: { action: () => Promise<{ ok: boolean; error?: string }>; name: string; redirectTo?: string }) {
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <span className="inline-grid gap-1">
      <button type="button" disabled={pending} className="text-red-700 underline disabled:opacity-60"
        onClick={() => {
          if (!confirm(`حذف المستخدم «${name}» نهائياً؟ ما يمكن التراجع.`)) return;
          start(async () => { const r = await action(); if (!r.ok) setErr(r.error ?? "تعذّر الحذف"); else { setErr(""); if (redirectTo) router.push(redirectTo); else router.refresh(); } });
        }}>{pending ? "جارٍ الحذف..." : "حذف"}</button>
      {err && <span className="text-xs text-red-700">{err}</span>}
    </span>
  );
}
