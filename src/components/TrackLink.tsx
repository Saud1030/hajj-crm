"use client";
import { useState } from "react";
import { createTrackLink } from "@/app/(app)/people/track-action";

export default function TrackLink({ personId, token }: { personId: string; token?: string | null }) {
  const [t, setT] = useState(token ?? "");
  const url = t ? `${typeof window === "undefined" ? "" : window.location.origin}/t/${t}` : "";
  return (
    <div className="space-y-2 text-sm">
      {url && <div className="flex gap-2 items-center"><input readOnly value={url} className="flex-1 rounded-lg border px-3 py-2 text-xs" onFocus={(e) => e.currentTarget.select()} /><button onClick={() => navigator.clipboard.writeText(url)} className="rounded-lg border px-3 py-2">نسخ</button></div>}
      <button onClick={async () => setT(await createTrackLink(personId))} className="rounded-lg bg-[#3b4a7a] px-4 py-2 text-white">{t ? "إنشاء رابط جديد (يلغي القديم)" : "إنشاء رابط تتبع"}</button>
    </div>
  );
}
