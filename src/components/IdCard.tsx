import Image from "next/image";

export type CardData = { id: string; fullName: string; kind: "employee" | "guide"; profession: string | null; no: string; valid: boolean; project?: string | null; department?: string | null; vehicle?: string | null };

/** The printable ID card. `qr` is an inline SVG string made on the server. */
export default function IdCard({ c, qr, domId }: { c: CardData; qr: string; domId?: string }) {
  return (
    <article id={domId} className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/10 print:break-inside-avoid">
      <header className="flex items-center justify-between bg-[#260b14] px-5 py-4 text-white">
        <Image src="/logo.png" alt="مايتي هاندز" width={44} height={38} className="h-auto w-11 rounded bg-white p-1" />
        <div className="text-left"><p className="text-xs text-[#fc950a]">بطاقة تعريف</p><p className="text-sm font-semibold">موسم الحج</p></div>
      </header>
      <div className="h-1.5 bg-[#fc950a]" />
      <div className="flex items-center gap-4 p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/card-photo/${c.id}`} alt="" className="h-28 w-24 shrink-0 rounded-xl bg-gray-100 object-cover ring-2 ring-[#fc950a]/40" />
        <div className="min-w-0 grid gap-1">
          <p className="text-lg font-bold leading-snug text-[#260b14]">{c.fullName}</p>
          <p className="text-sm text-gray-600">{c.kind === "guide" ? "مرشد" : "موظف"}{c.profession ? ` · ${c.profession}` : ""}</p>
          <p className="text-xs text-gray-500">رقم البطاقة: <span dir="ltr" className="font-semibold text-[#260b14]">{c.no}</span></p>
          <span className={`mt-1 w-fit rounded-full px-3 py-0.5 text-xs font-semibold ${c.valid ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{c.valid ? "سارية" : "غير سارية"}</span>
        </div>
      </div>
      {(c.project || c.department || c.vehicle) && (
        <dl className="mx-5 mb-4 grid gap-1 rounded-xl bg-[#fff7ec] px-4 py-3 text-xs">
          {c.project && <div className="flex justify-between gap-2"><dt className="text-gray-500">المشروع</dt><dd className="font-semibold text-[#260b14]">{c.project}</dd></div>}
          {c.department && <div className="flex justify-between gap-2"><dt className="text-gray-500">القسم</dt><dd className="font-semibold text-[#260b14]">{c.department}</dd></div>}
          {c.vehicle && <div className="flex justify-between gap-2"><dt className="text-gray-500">المركبة</dt><dd className="font-semibold text-[#260b14]">{c.vehicle}</dd></div>}
        </dl>
      )}
      <footer className="flex items-center justify-between border-t border-dashed px-5 py-4">
        <p className="max-w-[10rem] text-xs text-gray-500">امسح الرمز للتحقق من صحة البطاقة<br />mhryd.com</p>
        <div className="h-[84px] w-[84px] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
      </footer>
    </article>
  );
}
