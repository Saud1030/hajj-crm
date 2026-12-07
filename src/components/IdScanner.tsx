"use client";
import { useState } from "react";
import { mergeIdText, type IdFields } from "@/lib/idscan";

/** Downscales and boosts contrast so OCR is fast and the digits stay crisp. */
async function prepare(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext("2d")!;
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = d[i + 1] = d[i + 2] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
  const k = hi > lo ? 255 / (hi - lo) : 1;
  for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, (d[i] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(img, 0, 0);
  return c;
}

function setField(name: string, value: string) {
  const el = document.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`);
  if (!el) return false;
  if (el instanceof HTMLSelectElement && ![...el.options].some((o) => o.value === value)) return false;
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

export default function IdScanner() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "fail">("idle");
  const [msg, setMsg] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setState("busy"); setMsg("جارٍ قراءة الهوية...");
    try {
      const { createWorker } = await import("tesseract.js");
      const canvases = await Promise.all([...files].slice(0, 2).map(prepare));
      const [we, wa] = await Promise.all([createWorker("eng"), createWorker("ara")]);
      const texts: { eng: string; ara: string }[] = [];
      for (const c of canvases) {
        const [e, a] = await Promise.all([we.recognize(c), wa.recognize(c)]);
        texts.push({ eng: e.data.text, ara: a.data.text });
      }
      await Promise.all([we.terminate(), wa.terminate()]);
      const f: IdFields = mergeIdText(texts);
      const filled: string[] = [];
      if (f.nationalId && setField("nationalId", f.nationalId)) filled.push("رقم الهوية");
      if (f.fullName && setField("fullName", f.fullName)) filled.push("الاسم");
      if (f.nationality && setField("nationality", f.nationality)) filled.push("الجنسية");
      if (!filled.length) { setState("fail"); setMsg("ما قدرت أقرأ الهوية. صوّرها بإضاءة واضحة وبدون انعكاس، أو عبّي البيانات يدوياً."); return; }
      setState("done");
      setMsg(`تم تعبئة: ${filled.join("، ")}. راجع البيانات وصحّحها لو فيه خطأ${f.nameIsLatin ? " (الاسم انقرأ بالإنجليزي، اكتبه بالعربي)" : ""}.`);
    } catch {
      setState("fail"); setMsg("تعذّرت القراءة، عبّي البيانات يدوياً.");
    }
  }

  return (
    <div className="sm:col-span-2 rounded-lg border border-dashed border-[#3b4a7a] bg-[#3b4a7a]/5 p-3 text-sm">
      <label className="grid gap-1">
        <span className="font-medium">صوّر الهوية أو الإقامة وتتعبّى البيانات تلقائياً (الوجه والخلف أفضل)</span>
        <input type="file" accept="image/*" multiple disabled={state === "busy"} onChange={(e) => onFiles(e.target.files)} className="text-sm" />
      </label>
      {msg && <p className={`mt-2 ${state === "fail" ? "text-red-700" : state === "done" ? "text-green-700" : "text-gray-600"}`}>{msg}</p>}
      <p className="mt-1 text-xs text-gray-500">القراءة تتم داخل جوالك، والصورة ما ترفع لأي جهة.</p>
    </div>
  );
}
