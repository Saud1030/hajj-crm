"use client";
import { useState } from "react";
import { mergeIdText, type IdFields } from "@/lib/idscan";
import { fitImage } from "@/lib/imagefit";
import { findBarcodeCaption, captionBoxes } from "@/lib/barcode";
import { saudiIdValid } from "@/lib/idscan";

/** Downscales and boosts contrast so OCR is fast and the digits stay crisp. */
async function prepare(file: File, mode: "gray" | "bw" = "gray"): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const scale = mode === "bw" ? Math.min(2, 2400 / Math.max(bmp.width, bmp.height)) : Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext("2d")!;
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = d[i + 1] = d[i + 2] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
  const k = hi > lo ? 255 / (hi - lo) : 1;
  for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, (d[i] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = v; }
  if (mode === "bw") { // Otsu threshold: sharp black text on white
    const hist = new Array(256).fill(0); for (let i = 0; i < d.length; i += 4) hist[d[i] | 0]++;
    const total = d.length / 4; let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
    let wB = 0, sB = 0, max = 0, th = 128;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = total - wB; if (!wF) break; sB += t * hist[t]; const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (v > max) { max = v; th = t; } }
    for (let i = 0; i < d.length; i += 4) { const v = d[i] > th ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; }
  }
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

export default function IdScanner({ card, uploadEndpoint, photoName = "idPhotoUrl" }: { card?: boolean; uploadEndpoint?: string; photoName?: string } = {}) {
  const [photo, setPhoto] = useState("");
  const [thumb, setThumb] = useState("");
  const [upErr, setUpErr] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "fail">("idle");
  const [msg, setMsg] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setState("busy"); setMsg("جارٍ قراءة الهوية..."); setUpErr(""); setPhoto("");
    if (uploadEndpoint) {
      const first = files[0];
      setThumb((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(first); });
      fitImage(first, "id").then(async (f) => {
        const fd = new FormData(); fd.append("file", f);
        const r = await fetch(uploadEndpoint, { method: "POST", body: fd });
        const j = await r.json().catch(() => ({}));
        if (r.ok) setPhoto(j.url); else setUpErr(j.error ?? "فشل الرفع");
      }).catch(() => setUpErr("فشل الرفع، تأكد من الاتصال وحاول مرة أخرى"));
    }
    try {
      const { createWorker } = await import("tesseract.js");
      const [we, wa] = await Promise.all([createWorker("eng"), createWorker("ara")]);
      const texts: { eng: string; ara: string }[] = [];
      const files2 = [...files].slice(0, 2);
      const read = async (mode: "gray" | "bw") => {
        for (const file of files2) {
          const c = await prepare(file, mode);
          const [e, a] = await Promise.all([we.recognize(c), wa.recognize(c)]);
          texts.push({ eng: e.data.text, ara: a.data.text });
        }
      };
      // Numbers-only pass: sparse-text mode with digit whitelists finds the ID number (Arabic-Indic or Latin) anywhere on the card.
      const readDigits = async (mode: "gray" | "bw") => {
        await Promise.all([
          we.setParameters({ tessedit_char_whitelist: "0123456789", tessedit_pageseg_mode: "11" as never }),
          wa.setParameters({ tessedit_char_whitelist: "٠١٢٣٤٥٦٧٨٩0123456789", tessedit_pageseg_mode: "11" as never }),
        ]);
        for (const file of files2) {
          const c = await prepare(file, mode);
          const [e, a] = await Promise.all([we.recognize(c), wa.recognize(c)]);
          texts.push({ eng: e.data.text, ara: a.data.text });
        }
        await Promise.all([
          we.setParameters({ tessedit_char_whitelist: "", tessedit_pageseg_mode: "3" as never }),
          wa.setParameters({ tessedit_char_whitelist: "", tessedit_pageseg_mode: "3" as never }),
        ]);
      };
      const lacking = (f: IdFields) => !f.nationalId || !f.fullName || !!f.nameIsLatin || !f.nationality;
      await read("gray");
      if (!mergeIdText(texts).nationalId) { setMsg("جارٍ قراءة رقم الهوية..."); await readDigits("gray"); }
      // Sharper pass only when something important is still missing.
      if (lacking(mergeIdText(texts))) {
        setMsg("جارٍ تحسين دقة القراءة...");
        await read("bw");
        if (!mergeIdText(texts).nationalId) await readDigits("bw");
      }
      // Last resort: resident IDs print the number in Latin digits under the barcode. Crop it, enlarge, accept only a valid ID.
      if (!mergeIdText(texts).nationalId) {
        setMsg("جارٍ قراءة الرقم تحت الباركود...");
        await we.setParameters({ tessedit_char_whitelist: "0123456789", tessedit_pageseg_mode: "7" as never });
        search: for (const file of files2) {
          const c = await prepare(file, "gray");
          const px = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
          const gray = new Uint8Array(c.width * c.height);
          for (let i = 0; i < gray.length; i++) gray[i] = px[i * 4];
          const bar = findBarcodeCaption({ data: gray, width: c.width, height: c.height });
          if (!bar) continue;
          for (const b of captionBoxes(bar, c.width, c.height)) for (const hh of [200, 160, 260]) {
            const bw = b.x1 - b.x0, bh = b.y1 - b.y0; if (bw < 20 || bh < 8) continue;
            const k = hh / bh, o = document.createElement("canvas");
            o.width = Math.round(bw * k) + 60; o.height = hh + 40;
            const g = o.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, o.width, o.height);
            g.drawImage(c, b.x0, b.y0, bw, bh, 30, 20, Math.round(bw * k), hh);
            const t = (await we.recognize(o)).data.text.replace(/\D/g, "");
            const hit = (t.match(/[12]\d{9}/g) || []).find(saudiIdValid);
            if (hit) { texts.push({ eng: hit, ara: "" }); break search; }
          }
        }
      }
      await Promise.all([we.terminate(), wa.terminate()]);
      const f: IdFields = mergeIdText(texts);
      const filled: string[] = [];
      if (f.nationalId && setField("nationalId", f.nationalId)) filled.push("رقم الهوية");
      if (f.fullName && setField("fullName", f.fullName)) filled.push("الاسم");
      if (f.nationality && setField("nationality", f.nationality)) filled.push("الجنسية");
      if (f.profession && setField("profession", f.profession)) filled.push("المهنة");
      if (f.birthDate && setField("birthDate", f.birthDate)) filled.push("تاريخ الميلاد");
      if (f.idExpiry && setField("idExpiry", f.idExpiry)) filled.push("تاريخ الانتهاء");
      if (!filled.length) { setState("fail"); setMsg("ما قدرت أقرأ الهوية. صوّرها بإضاءة واضحة وبدون انعكاس، أو عبّي البيانات يدوياً."); return; }
      setState("done");
      setMsg(`تم تعبئة: ${filled.join("، ")}. راجع البيانات وصحّحها لو فيه خطأ${f.nameIsLatin ? " (الاسم انقرأ بالإنجليزي، اكتبه بالعربي)" : ""}.`);
    } catch {
      setState("fail"); setMsg("تعذّرت القراءة، عبّي البيانات يدوياً.");
    }
  }

  if (card) return (
    <div className="min-w-0 grid gap-2">
      {uploadEndpoint && <input type="hidden" name={photoName} value={photo} />}
      <label className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed p-3 transition active:scale-[.99] ${photo ? "border-emerald-500 bg-emerald-50" : "border-[#fc950a]/60 bg-[#fff7ec] hover:bg-[#fff1dc]"} ${state === "busy" ? "opacity-70" : ""}`}>
        <input type="file" accept="image/*" multiple disabled={state === "busy"} onChange={(e) => onFiles(e.target.files)} className="sr-only" />
        <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-3xl shadow-inner">
          {thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" /> : <span aria-hidden>🪪</span>}
        </span>
        <span className="min-w-0 grid gap-0.5">
          <span className="font-semibold text-[#260b14]">{state === "busy" ? "جارٍ قراءة الهوية..." : photo ? "تم رفع الصورة ✓" : "صوّر الهوية أو الإقامة"}</span>
          <span className="text-xs text-gray-500">{photo ? "اضغط لتغيير الصورة" : "تتعبّى البيانات تلقائياً (الوجه والخلف أفضل)"}</span>
        </span>
      </label>
      <p className="text-xs text-gray-500">{uploadEndpoint ? "القراءة تتم داخل جوالك، وصورة الهوية تُحفظ مع طلبك." : "القراءة تتم داخل جوالك، والصورة ما ترفع لأي جهة."}</p>
      {upErr && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{upErr}</p>}
      {msg && <p className={`rounded-xl px-3 py-2 text-sm ${state === "fail" ? "bg-red-50 text-red-700" : state === "done" ? "bg-emerald-50 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>{msg}</p>}
    </div>
  );
  return (
    <div className="sm:col-span-2 rounded-lg border border-dashed border-[#3b4a7a] bg-[#3b4a7a]/5 p-3 text-sm">
      <label className="grid gap-1">
        <span className="font-medium">صوّر الهوية أو الإقامة وتتعبّى البيانات تلقائياً (الوجه والخلف أفضل)</span>
        <input type="file" accept="image/*" multiple disabled={state === "busy"} onChange={(e) => onFiles(e.target.files)} className="text-sm" />
      </label>
      {msg && <p className={`mt-2 ${state === "fail" ? "text-red-700" : state === "done" ? "text-green-700" : "text-gray-600"}`}>{msg}</p>}
      <p className="mt-1 text-xs text-gray-500">{uploadEndpoint ? "القراءة تتم داخل جوالك، وصورة الهوية تُحفظ مع طلبك." : "القراءة تتم داخل جوالك، والصورة ما ترفع لأي جهة."}</p>
    </div>
  );
}
