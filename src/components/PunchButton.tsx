"use client";
import { useState, useTransition } from "react";
import { punchAction } from "@/app/(app)/attendance/scan/actions";
import { currentPoint } from "@/lib/geo-client";

export default function PunchButton({ cardId }: { cardId: string }) {
  const [res, setRes] = useState<Awaited<ReturnType<typeof punchAction>> | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-2 pt-2">
      <button type="button" disabled={pending} onClick={() => start(async () => setRes(await punchAction(cardId, undefined, await currentPoint())))} className="rounded-xl bg-[#3b4a7a] px-4 py-2.5 font-medium text-white disabled:opacity-60">{pending ? "جارٍ التسجيل..." : "تسجيل حضور / انصراف"}</button>
      {res && (res.ok
        ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{res.action === "in" ? "تم تسجيل حضور" : "تم تسجيل انصراف"} {res.name}</p>
        : <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{res.error}</p>)}
    </div>
  );
}
