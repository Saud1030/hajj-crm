"use client";
import { useEffect, useRef, useState } from "react";
import { punchAction } from "@/app/(app)/attendance/scan/actions";
import { currentPoint } from "@/lib/geo-client";

type Entry = { key: number; ok: boolean; text: string; at: string };
const ID_IN_URL = /\/card\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
const hhmm = (d: Date) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(d);

/** Camera scanner: reads the QR on an ID card and toggles that person's attendance. Works on iPhone and Android (jsQR decoding). */
export default function CardScanner() {
  const video = useRef<HTMLVideoElement>(null);
  const loc = useRef("");
  const [err, setErr] = useState("");
  const [log, setLog] = useState<Entry[]>([]);
  const [flash, setFlash] = useState<"" | "ok" | "bad">("");

  useEffect(() => {
    let stop = false, stream: MediaStream | undefined, timer: ReturnType<typeof setTimeout>;
    const busy = new Map<string, number>(); // card id -> ignore until
    const canvas = document.createElement("canvas");
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
        const v = video.current!; v.srcObject = stream; await v.play();
        const { default: jsQR } = await import("jsqr");
        const tick = async () => {
          if (stop) return;
          if (v.videoWidth) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight;
            const g = canvas.getContext("2d", { willReadFrequently: true })!; g.drawImage(v, 0, 0);
            const img = g.getImageData(0, 0, canvas.width, canvas.height);
            const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
            const id = hit && ID_IN_URL.exec(hit.data)?.[1];
            if (id && (busy.get(id) ?? 0) < Date.now()) {
              busy.set(id, Date.now() + 6000);
              const r = await punchAction(id, loc.current, await currentPoint(3000));
              setFlash(r.ok ? "ok" : "bad"); setTimeout(() => setFlash(""), 900);
              try { navigator.vibrate?.(r.ok ? 80 : [60, 40, 60]); } catch {}
              setLog((l) => [{ key: Date.now(), ok: r.ok, at: hhmm(new Date()), text: r.ok ? `${r.action === "in" ? "حضور" : "انصراف"}: ${r.name}` : r.error }, ...l].slice(0, 12));
            }
          }
          timer = setTimeout(tick, 220);
        };
        tick();
      } catch (e) {
        const n = (e as { name?: string })?.name;
        setErr(n === "NotAllowedError" ? "الكاميرا ممنوعة لهذا الموقع. اضغط على أيقونة القفل بجانب رابط الموقع، اسمح بالكاميرا، ثم حدّث الصفحة."
          : n === "NotFoundError" || n === "OverconstrainedError" ? "ما لقيت كاميرا في هذا الجهاز. افتح الصفحة من الجوال."
          : n === "NotReadableError" ? "الكاميرا مستخدمة من تطبيق ثاني. أغلقه وحدّث الصفحة."
          : "تعذّر تشغيل الكاميرا. تأكد أن الصفحة مفتوحة من متصفح الجوال العادي (Safari أو Chrome) وليس من داخل تطبيق مثل واتساب.");
      }
    })();
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className="grid max-w-md gap-3">
      <input placeholder="اسم الموقع (اختياري، وإلا يُسجَّل موقعك من الجوال)" onChange={(e) => { loc.current = e.target.value; }} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
      <div className={`relative overflow-hidden rounded-2xl bg-black ring-4 transition ${flash === "ok" ? "ring-emerald-500" : flash === "bad" ? "ring-red-500" : "ring-transparent"}`}>
        <video ref={video} playsInline muted className="aspect-square w-full object-cover" />
        <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-dashed border-white/70" />
      </div>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <p className="text-xs text-gray-500">وجّه الكاميرا على رمز QR في البطاقة. أول مسح بالنهار حضور، والمسح الثاني انصراف. اسمح للموقع بمعرفة موقعك ليُسجَّل مكان المسح.</p>
      <ul className="grid gap-1.5">
        {log.map((e) => <li key={e.key} className={`flex justify-between rounded-lg px-3 py-2 text-sm ${e.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}><span>{e.text}</span><span className="text-xs opacity-70">{e.at}</span></li>)}
      </ul>
    </div>
  );
}
