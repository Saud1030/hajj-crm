"use client";
import { useEffect, useRef, useState } from "react";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";

type Row = { personId: string; fullName: string; kind: string; lat: number; lng: number; accuracy: number | null; source: string; recordedAt: string };
const fmt = (iso: string) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";

function dot(color: string) {
  const d = document.createElement("div");
  d.style.cssText = `width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)`;
  return d;
}

export default function LiveMap() {
  const el = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState(KEY ? "" : "مفتاح خرائط قوقل غير مضبوط (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)");

  useEffect(() => {
    if (!KEY) return;
    let stop = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    (async () => {
      setOptions({ key: KEY, v: "weekly", language: "ar", region: "SA" });
      const [{ Map, InfoWindow }, { AdvancedMarkerElement }, { LatLngBounds }] = await Promise.all([importLibrary("maps"), importLibrary("marker"), importLibrary("core")]);
      if (stop || !el.current) return;
      const map = new Map(el.current, { center: { lat: 21.4225, lng: 39.8262 }, zoom: 11, mapId: MAP_ID });
      const info = new InfoWindow();
      let markers: google.maps.marker.AdvancedMarkerElement[] = [];
      let fitted = false;
      async function load() {
        const r = await fetch("/api/locations", { cache: "no-store" });
        if (!r.ok) return setErr("تعذر جلب المواقع");
        const data: Row[] = await r.json(); setErr(""); setRows(data);
        markers.forEach((m) => { m.map = null; }); markers = [];
        for (const p of data) {
          const m = new AdvancedMarkerElement({ map, position: { lat: p.lat, lng: p.lng }, title: p.fullName, content: dot(p.kind === "guide" ? "#c2410c" : "#1d4ed8"), gmpClickable: true });
          m.addEventListener("gmp-click", () => {
            const box = document.createElement("div"); box.style.direction = "rtl";
            box.textContent = `${p.fullName} — آخر ظهور ${fmt(p.recordedAt)}`;
            info.setContent(box); info.open({ anchor: m, map });
          });
          markers.push(m);
        }
        if (data.length && !fitted) {
          const b = new LatLngBounds(); data.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
          map.fitBounds(b, 60); fitted = true;
          if (data.length === 1) map.setZoom(16);
        }
      }
      await load();
      timer = setInterval(load, 30_000);
    })().catch(() => setErr("تعذر تحميل خرائط قوقل، تأكد من المفتاح وتفعيل Maps JavaScript API"));
    return () => { stop = true; if (timer) clearInterval(timer); };
  }, []);

  return (
    <div className="space-y-3">
      <div ref={el} className="h-[480px] w-full rounded-xl bg-gray-200 shadow-sm" />
      {err && <p className="text-red-700 text-sm">{err}</p>}
      <p className="text-sm text-gray-500">{rows.length} على الخريطة · موظف (أزرق) · مرشد (برتقالي) · يتحدث كل 30 ثانية</p>
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-600"><tr><th className="p-3 text-right">الاسم</th><th className="p-3 text-right">آخر ظهور</th><th className="p-3 text-right">الدقة</th></tr></thead>
          <tbody>{rows.map((p) => <tr key={p.personId} className="border-t"><td className="p-3">{p.fullName}</td><td className="p-3">{fmt(p.recordedAt)}</td><td className="p-3">{p.accuracy ? `${Math.round(p.accuracy)} م` : "—"}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
