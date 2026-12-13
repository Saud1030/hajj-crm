"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

type Row = { personId: string; fullName: string; kind: string; lat: number; lng: number; accuracy: number | null; source: string; recordedAt: string };
const fmt = (iso: string) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default function LiveMap() {
  const el = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let cleanup = () => {};
    (async () => {
      const L = (await import("leaflet")).default;
      if (stop || !el.current) return;
      const map = L.map(el.current).setView([21.4225, 39.8262], 11);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© مساهمو OpenStreetMap" }).addTo(map);
      const layer = L.layerGroup().addTo(map);
      cleanup = () => map.remove();
      let fitted = false;
      async function load() {
        const r = await fetch("/api/locations", { cache: "no-store" });
        if (!r.ok) return setErr("تعذر جلب المواقع");
        const data: Row[] = await r.json(); setErr(""); setRows(data);
        layer.clearLayers();
        for (const p of data) {
          const color = p.kind === "guide" ? "#c2410c" : "#1d4ed8";
          const icon = L.divIcon({ className: "", iconSize: [18, 18], iconAnchor: [9, 9], html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)"></div>` });
          const box = document.createElement("div"); box.style.direction = "rtl";
          box.textContent = `${p.fullName} — آخر ظهور ${fmt(p.recordedAt)}`;
          L.marker([p.lat, p.lng], { icon, title: p.fullName }).bindPopup(box).addTo(layer);
        }
        if (data.length && !fitted) {
          map.fitBounds(L.latLngBounds(data.map((p) => [p.lat, p.lng] as [number, number])), { padding: [60, 60], maxZoom: 16 });
          fitted = true;
        }
      }
      await load();
      timer = setInterval(load, 30_000);
    })().catch(() => setErr("تعذر تحميل الخريطة"));
    return () => { stop = true; if (timer) clearInterval(timer); cleanup(); };
  }, []);

  return (
    <div className="space-y-3">
      <div ref={el} className="h-[480px] w-full z-0 rounded-xl bg-gray-200 shadow-sm" />
      {err && <p className="text-red-700 text-sm">{err}</p>}
      <p className="text-sm text-gray-500">{rows.length} على الخريطة · موظف (أزرق) · مرشد (برتقالي) · يتحدث كل 30 ثانية</p>
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-600"><tr><th className="p-3 text-right">الاسم</th><th className="p-3 text-right">آخر ظهور</th><th className="p-3 text-right">الدقة</th></tr></thead>
          <tbody>{rows.map((p) => <tr key={p.personId} className="border-t"><td className="p-3">{p.fullName}</td><td className="p-3">{fmt(p.recordedAt)}</td><td className="p-3">{p.accuracy ? `${Math.round(p.accuracy)} م` : "—"}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
