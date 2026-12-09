"use client";
import { useState } from "react";

/** Save the card as a PNG, share the link on WhatsApp, copy the link, or print. */
export default function CardActions({ targetId, url, fileName }: { targetId: string; url: string; fileName: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const btn = "rounded-xl px-4 py-2 text-sm font-medium shadow-sm active:scale-[.98]";
  async function save() {
    const el = document.getElementById(targetId); if (!el) return;
    setBusy(true); setMsg("");
    try {
      const { toPng } = await import("html-to-image");
      const data = await toPng(el, { pixelRatio: 3, cacheBust: true, backgroundColor: "#ffffff" });
      const a = document.createElement("a"); a.href = data; a.download = `${fileName}.png`; a.click();
    } catch { setMsg("تعذّر حفظ الصورة، استخدم لقطة الشاشة أو الطباعة"); }
    setBusy(false);
  }
  async function copy() { try { await navigator.clipboard.writeText(url); setMsg("تم نسخ الرابط"); } catch { setMsg(url); } }
  return (
    <div className="grid gap-2 print:hidden">
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={save} disabled={busy} className={`${btn} bg-[#fc950a] text-[#260b14] disabled:opacity-60`}>{busy ? "جارٍ الحفظ..." : "حفظ كصورة"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className={`${btn} bg-emerald-600 text-white`}>مشاركة واتساب</a>
        <button type="button" onClick={copy} className={`${btn} bg-white ring-1 ring-black/10`}>نسخ الرابط</button>
        <button type="button" onClick={() => window.print()} className={`${btn} bg-white ring-1 ring-black/10`}>طباعة</button>
      </div>
      {msg && <p className="text-center text-xs text-gray-600">{msg}</p>}
    </div>
  );
}
