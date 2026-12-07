"use client";
import { useState } from "react";

export default function PhotoUpload({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true); setErr("");
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setUrl(j.url); else setErr(j.error ?? "فشل الرفع");
  }
  return (
    <div className="grid gap-1 text-sm">
      <span className="text-gray-600">{label}</span>
      <input type="hidden" name={name} value={url} />
      <input type="file" accept="image/*,application/pdf" onChange={onFile} className="text-sm" />
      {busy && <span className="text-gray-500">جارٍ الرفع...</span>}
      {err && <span className="text-red-700">{err}</span>}
      {url && <a href={url} target="_blank" className="text-[#3b4a7a] underline">عرض الملف</a>}
    </div>
  );
}
