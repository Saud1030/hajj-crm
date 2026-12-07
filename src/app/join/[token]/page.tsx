import Image from "next/image";
import { JField, JSelect, Step } from "@/components/join-ui";
import LangToggle from "@/components/LangToggle";
import { getLang } from "@/lib/i18n/lang";
import JoinForm from "@/components/JoinForm";
import IdScanner from "@/components/IdScanner";
import PhotoUpload from "@/components/PhotoUpload";
import { linkByToken, linkClosedReason, joinLookups } from "@/lib/join";
import { joinAction } from "./actions";

export const dynamic = "force-dynamic";

// Eight-point star tile, drawn in gold at low opacity over the dark header.
const PATTERN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><g fill='none' stroke='#fc950a' stroke-opacity='.22' stroke-width='1.2'><rect x='14' y='14' width='36' height='36'/><rect x='14' y='14' width='36' height='36' transform='rotate(45 32 32)'/><circle cx='32' cy='32' r='6'/></g></svg>`,
)}")`;

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lang = await getLang();
  const link = await linkByToken(token);
  const closed = linkClosedReason(link);
  const lk = !closed && link ? await joinLookups(link.companyId) : null;
  const endpoint = `/api/join-upload?token=${token}`;
  return (
    <div className="min-h-screen bg-[#f6f1ea] pb-10">
      <header className="relative overflow-hidden bg-[#260b14] px-5 pb-16 pt-5 text-center text-white" style={{ backgroundImage: PATTERN }}>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-l from-transparent via-[#fc950a] to-transparent" />
        <div className="mx-auto flex max-w-lg justify-end"><LangToggle lang={lang} className="bg-white/10 text-white" /></div>
        <div className="mx-auto mt-1 w-fit rounded-2xl bg-white px-4 py-2 shadow-lg">
          <Image src="/logo.png" alt="مايتي هاندز" width={60} height={52} className="h-auto w-14" priority />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">أهلاً بك في موسم الحج</h1>
        <p className="mt-1 text-sm text-white/75">سجّل بياناتك للانضمام إلى فريق مايتي هاندز</p>
      </header>

      <main className="mx-auto -mt-10 max-w-lg px-4">
        <div className="rounded-3xl bg-white p-5 shadow-xl shadow-[#260b14]/10">
          {closed || !lk ? (
            <div className="grid place-items-center gap-3 py-8 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-red-50 text-3xl" aria-hidden>🔒</span>
              <p className="font-medium text-red-700">{closed}</p>
            </div>
          ) : (
            <JoinForm action={joinAction.bind(null, token)} submitLabel="إرسال">
              <Step n={1} title="صوّر هويتك"><IdScanner card /></Step>
              <Step n={2} title="بياناتك">
                <JField label="الاسم الكامل" name="fullName" required />
                <JField label="رقم الجوال" name="phone" required type="tel" inputMode="tel" />
                <JField label="رقم الهوية" name="nationalId" required inputMode="numeric" />
                <div className="grid grid-cols-2 gap-3">
                  <JSelect label="النوع" name="kind" required options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
                  <JSelect label="المدينة" name="city" options={lk.cities.map((n) => ({ value: n, label: n }))} />
                </div>
                <JSelect label="الجنسية" name="nationality" options={lk.nationalities.map((n) => ({ value: n, label: n }))} />
              </Step>
              <Step n={3} title="الصور">
                <PhotoUpload card name="photoUrl" label="الصورة الشخصية" endpoint={endpoint} imageOnly capture="user" required preview={false} hint="صورة واضحة للوجه" />
                <PhotoUpload card name="idPhotoUrl" label="صورة الهوية أو الإقامة" endpoint={endpoint} imageOnly capture="environment" required preview={false} hint="بدون انعكاس وبإضاءة واضحة" />
              </Step>
              <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            </JoinForm>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-gray-500">بياناتك تُستخدم لأغراض التوظيف فقط</p>
      </main>
    </div>
  );
}
