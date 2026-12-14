import OtpForm from "./OtpForm";
import { watiOtpConfigured } from "@/lib/wati";
import { DEMO_NATIONAL_ID } from "@/lib/demo";

export const dynamic = "force-dynamic";
export const metadata = { title: "دخول المتقدم - مايتي هاندز", robots: { index: false } };
export default function ApplicantLogin() {
  return (
    <main className="min-h-screen grid place-items-center bg-[#f6f1ea] p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md border-t-4 border-[#fc950a]">
        <h1 className="mb-5 text-center text-lg font-semibold text-[#260b14]">متابعة طلبك</h1>
        {!watiOtpConfigured() && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-sm text-amber-800">وضع تجريبي: جرّب برقم الهوية <b dir="ltr">{DEMO_NATIONAL_ID}</b>. إرسال الرمز بالواتساب غير مفعّل بعد.</p>}
        <OtpForm />
      </div>
    </main>
  );
}
