"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

type Row = { personId: string; fullName: string; kind: string; lat: number; lng: number; accuracy: number | null; source: string; recordedAt: string };
const fmt = (iso: string) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default function LiveMap() {
  const el = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState("");
  const state = useRef<{ map?: import("leaflet").Map; layer?: import("leaflet").LayerGroup; fitted: boolean }>({ fitted: false });

  useEffect(() => {
    let stop = false;
    (async () => {
      const L = await import("leaflet");
      if (stop || !el.current || state.current.map) return;
      const map = L.map(el.current).setView([21.4225, 39.8262], 11);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
      state.current.map = map; state.current.layer = L.layerGroup().addTo(map);
      async function load() {
        const r = await fetch("/api/locations", { cache: "no-store" });
        if (!r.ok) return setErr("تعذر جلب المواقع");
        const data: Row[] = await r.json(); setErr(""); setRows(data);
        const layer = state.current.layer!; layer.clearLayers();
        for (const p of data) {
          const color = p.kind === "guide" ? "#c2410c" : "#1d4ed8";
          L.circleMarker([p.lat, p.lng], { radius: 9, color, fillColor: color, fillOpacity: 0.8 }).bindTooltip(`${p.fullName} — ${fmt(p.recordedAt)}`, { permanent: false }).addTo(layer);
        }
        if (data.length && !state.current.fitted) { map.fitBounds(L.latLngBounds(data.map((p) => [p.lat, p.lng] as [number, number])).pad(0.2), { maxZoom: 16 }); state.current.fitted = true; }
      }
      await load();
      const t = setInterval(load, 30_000);
      (state.current as { timer?: ReturnType<typeof setInterval> }).timer = t;
    })();
    return () => { stop = true; clearInterval((state.current as { timer?: ReturnType<typeof setInterval> }).timer); state.current.map?.remove(); state.current.map = undefined; };
  }, []);

  return (
    <div className="space-y-3">
      <div ref={el} className="h-[480px] w-full rounded-xl shadow-sm z-0" />
      {err && <p className="text-red-700 text-sm">{err}</p>}
      <p className="text-sm text-gray-500">{rows.length} على الخريطة · موظف (أزرق) · مرشد (برتقالي) · يتحدث كل 30 ثانية</p>
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-600"><tr><th className="p-3 text-right">الاسم</th><th className="p-3 text-right">آخر ظهور</th><th className="p-3 text-right">الدقة</th></tr></thead>
          <tbody>{rows.map((p) => <tr key={p.personId} className="border-t"><td className="p-3">{p.fullName}</td><td className="p-3">{fmt(p.recordedAt)}</td><td className="p-3">{p.accuracy ? `${Math.round(p.accuracy)} م` : "—"}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
