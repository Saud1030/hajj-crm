import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Image from "next/image";
import QRCode from "qrcode";
import { getCard } from "@/lib/card";
import PrintButton from "@/components/PrintButton";

export const metadata = { title: "بطاقة التعريف - مايتي هاندز", robots: { index: false } };

export default async function CardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const c = await getCard(id);
  if (!c) notFound();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const url = `${h.get("x-forwarded-proto") ?? "https"}://${host}/card/${id}`;
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, width: 120, color: { dark: "#260b14", light: "#ffffff" } });
  const isNew = (await searchParams).new === "1";
  return (
    <main className="min-h-screen bg-[#f6f1ea] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto grid max-w-sm gap-4 print:max-w-none">
        {isNew && <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800 print:hidden">تم استلام بياناتك وإصدار بطاقتك. احفظ الصفحة أو صوّر البطاقة.</p>}
        <article className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-black/5 print:shadow-none">
          <header className="flex items-center justify-between bg-[#260b14] px-5 py-4 text-white">
            <Image src="/logo.png" alt="مايتي هاندز" width={44} height={38} className="h-auto w-11 rounded bg-white p-1" />
            <div className="text-left"><p className="text-xs text-[#fc950a]">بطاقة تعريف</p><p className="text-sm font-semibold">موسم الحج</p></div>
          </header>
          <div className="h-1.5 bg-[#fc950a]" />
          <div className="flex items-center gap-4 p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/card-photo/${id}`} alt="" className="h-28 w-24 shrink-0 rounded-xl bg-gray-100 object-cover ring-2 ring-[#fc950a]/40" />
            <div className="min-w-0 grid gap-1">
              <p className="text-lg font-bold leading-snug text-[#260b14]">{c.fullName}</p>
              <p className="text-sm text-gray-600">{c.kind === "guide" ? "مرشد" : "موظف"}{c.profession ? ` · ${c.profession}` : ""}</p>
              <p className="text-xs text-gray-500">رقم البطاقة: <span dir="ltr" className="font-semibold text-[#260b14]">{c.no}</span></p>
              <span className={`mt-1 w-fit rounded-full px-3 py-0.5 text-xs font-semibold ${c.valid ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{c.valid ? "سارية" : "غير سارية"}</span>
            </div>
          </div>
          <footer className="flex items-center justify-between border-t border-dashed px-5 py-4">
            <p className="max-w-[10rem] text-xs text-gray-500">امسح الرمز للتحقق من صحة البطاقة</p>
            <div className="h-[84px] w-[84px] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
          </footer>
        </article>
        <div className="flex justify-center print:hidden"><PrintButton /></div>
      </div>
    </main>
  );
}
