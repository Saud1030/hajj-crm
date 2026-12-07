"use client";
import { useEffect, useRef, useState } from "react";

const PING_MS = 30_000;

export default function Tracker({ name, token }: { name: string; token?: string }) {
  const [msg, setMsg] = useState("");
  const [live, setLive] = useState(false);
  const watchId = useRef<number | null>(null);
  const last = useRef(0);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  async function send(action: string, pos: GeolocationPosition) {
    const r = await fetch("/api/location", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, action, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }) });
    return { ok: r.ok, body: await r.json().catch(() => ({})) as { error?: string; already?: boolean } };
  }
  const geoErr = (e: GeolocationPositionError) => setMsg(e.code === 1 ? "فعّل إذن الموقع للمتصفح ثم أعد المحاولة" : "تعذر تحديد الموقع، تأكد من تشغيل GPS");

  function once(action: "checkin" | "checkout") {
    if (!navigator.geolocation) return setMsg("المتصفح لا يدعم تحديد الموقع");
    setMsg("جارٍ تحديد موقعك...");
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const r = await send(action, pos);
      setMsg(r.ok ? (action === "checkin" ? (r.body.already ? "حضورك مسجل مسبقاً اليوم" : "تم تسجيل حضورك") : "تم تسجيل انصرافك") : r.body.error ?? "فشل التسجيل");
    }, geoErr, { enableHighAccuracy: true, timeout: 20000 });
  }

  async function startLive() {
    if (!navigator.geolocation) return setMsg("المتصفح لا يدعم تحديد الموقع");
    setLive(true); setMsg("التتبع المباشر شغّال، أبقِ هذه الصفحة مفتوحة");
    try { wake.current = await (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request("screen"); } catch {}
    watchId.current = navigator.geolocation.watchPosition(async (pos) => {
      if (Date.now() - last.current < PING_MS) return;
      last.current = Date.now();
      const r = await send("ping", pos);
      if (!r.ok) setMsg(r.body.error ?? "فشل إرسال الموقع");
    }, geoErr, { enableHighAccuracy: true, maximumAge: 10000 });
  }
  function stopLive() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    wake.current?.release().catch(() => {}); setLive(false); setMsg("تم إيقاف التتبع");
  }
  useEffect(() => () => { if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current); }, []);

  const btn = "w-full rounded-xl px-5 py-4 text-lg text-white";
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow space-y-4 text-center">
        <h1 className="text-xl font-semibold">مرحباً {name}</h1>
        <button onClick={() => once("checkin")} className={`${btn} bg-green-700`}>تسجيل حضور</button>
        <button onClick={() => once("checkout")} className={`${btn} bg-red-700`}>تسجيل انصراف</button>
        {live
          ? <button onClick={stopLive} className={`${btn} bg-gray-600`}>إيقاف التتبع المباشر</button>
          : <button onClick={startLive} className={`${btn} bg-[#3b4a7a]`}>تشغيل التتبع المباشر</button>}
        {msg && <p className="text-sm text-gray-700">{msg}</p>}
        <p className="text-xs text-gray-400">التتبع المباشر يعمل والصفحة مفتوحة والشاشة شغّالة.</p>
      </div>
    </div>
  );
}
