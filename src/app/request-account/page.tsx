import Image from "next/image";
import Link from "next/link";
import LangToggle from "@/components/LangToggle";
import { getLang } from "@/lib/i18n/lang";
import ActionForm from "@/components/ActionForm";
import { Field } from "@/components/ui";
import { requestAccountAction } from "./actions";

export default async function RequestAccount() {
  const lang = await getLang();
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="fixed top-3 left-3"><LangToggle lang={lang} /></div>
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md border-t-4 border-[#fc950a]">
        <div className="flex flex-col items-center gap-3 mb-6">
          <Image src="/logo.png" alt="مايتي هاندز" width={120} height={104} priority className="h-auto w-28" />
          <h1 className="text-lg font-semibold text-[#260b14]">طلب حساب جديد</h1>
          <p className="text-xs text-gray-500 text-center">بعد إرسال الطلب لا تقدر تدخل إلا لما يوافق المدير.</p>
        </div>
        <ActionForm action={requestAccountAction} submitLabel="إرسال الطلب" successMessage="تم إرسال الطلب، بانتظار موافقة المدير" className="flex flex-col gap-4">
          <Field label="الاسم" name="name" required />
          <Field label="البريد الإلكتروني" name="email" type="email" required />
          <Field label="الجوال" name="phone" />
          <Field label="كلمة المرور (8 أحرف على الأقل)" name="password" type="password" required />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        </ActionForm>
        <p className="mt-4 text-sm"><Link href="/login" className="text-[#3b4a7a] underline">رجوع لتسجيل الدخول</Link></p>
      </div>
    </main>
  );
}
