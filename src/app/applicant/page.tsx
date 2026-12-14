import OtpForm from "./OtpForm";
import { watiOtpConfigured } from "@/lib/wati";

export const dynamic = "force-dynamic";
export const metadata = { title: "دخول المتقدم - مايتي هاندز", robots: { index: false } };
export default function ApplicantLogin() {
  return (
    <main className="min-h-screen grid place-items-center bg-[#f6f1ea] p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md border-t-4 border-[#fc950a]">
        <h1 className="mb-5 text-center text-lg font-semibold text-[#260b14]">متابعة طلبك</h1>
        {watiOtpConfigured() ? <OtpForm /> : <p className="text-center text-sm text-gray-600">الدخول برمز التحقق غير مفعّل بعد. استخدم رابط بطاقتك الذي ظهر لك عند التسجيل.</p>}
      </div>
    </main>
  );
}
