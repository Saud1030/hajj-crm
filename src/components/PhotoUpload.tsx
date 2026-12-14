"use client";
import { useState } from "react";
import { fitImage, type FitShape } from "@/lib/imagefit";

/** Shrinks big phone photos before upload (faster, cheaper); non-images pass through untouched. */
export async function shrink(f: File): Promise<File> {
  if (!f.type.startsWith("image/") || f.size < 400 * 1024) return f;
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < f.size ? new File([blob], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}

export default function PhotoUpload({ name, label, defaultValue, endpoint = "/api/upload", imageOnly, capture, required, preview = true, card, hint, shape }: {
  name: string; label: string; defaultValue?: string; endpoint?: string; imageOnly?: boolean; capture?: "user" | "environment"; required?: boolean; preview?: boolean; card?: boolean; hint?: string; shape?: FitShape;
}) {
  const [thumb, setThumb] = useState("");
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f0 = e.target.files?.[0]; if (!f0) return;
    setBusy(true); setErr(""); if (card) setThumb((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(f0); });
    try {
      const fd = new FormData(); fd.append("file", shape ? await fitImage(f0, shape) : await shrink(f0));
      const r = await fetch(endpoint, { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setUrl(j.url); else setErr(j.error ?? "فشل الرفع");
    } catch { setErr("فشل الرفع، تأكد من الاتصال وحاول مرة أخرى"); }
    setBusy(false);
  }
  if (card) return (
    <div className="min-w-0 text-sm">
      <span className="mb-1.5 block font-medium text-[#260b14]">{label}{required && <span className="text-[#fc950a]"> *</span>}</span>
      <input type="hidden" name={name} value={url} />
      <label className={`flex min-h-28 cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed p-3 transition active:scale-[.99] ${url && !busy ? "border-emerald-500 bg-emerald-50" : "border-[#fc950a]/60 bg-[#fff7ec] hover:bg-[#fff1dc]"}`}>
        <input type="file" accept={imageOnly ? "image/*" : "image/*,application/pdf"} capture={capture} onChange={onFile} className="sr-only" />
        <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-3xl shadow-inner">
          {thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" /> : <span aria-hidden>📷</span>}
        </span>
        <span className="min-w-0 grid gap-0.5">
          <span className="font-semibold text-[#260b14]">{busy ? "جارٍ الرفع..." : url ? "تم رفع الملف ✓" : "اضغط للتصوير أو الاختيار"}</span>
          <span className="text-xs text-gray-500">{url && !busy ? "اضغط لتغيير الصورة" : hint ?? ""}</span>
        </span>
      </label>
      {err && <span className="mt-1 block text-red-700">{err}</span>}
    </div>
  );
  return (
    <div className="grid gap-1 text-sm">
      <span className="text-gray-600">{label}{required && " *"}</span>
      <input type="hidden" name={name} value={url} />
      <input type="file" accept={imageOnly ? "image/*" : "image/*,application/pdf"} capture={capture} onChange={onFile} className="text-sm" />
      {busy && <span className="text-gray-500">جارٍ الرفع...</span>}
      {err && <span className="text-red-700">{err}</span>}
      {url && !busy && (preview
        ? <a href={url} target="_blank" className="text-[#3b4a7a] underline">عرض الملف</a>
        : <span className="text-green-700">تم رفع الملف ✓</span>)}
    </div>
  );
}
