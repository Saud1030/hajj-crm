import Image from "next/image";
import Link from "next/link";
import LangToggle from "@/components/LangToggle";
import { getLang } from "@/lib/i18n/lang";
import ActionForm from "@/components/ActionForm";
import { Field } from "@/components/ui";
import { loginAction } from "./actions";

export default async function Login() {
  const lang = await getLang();
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="fixed top-3 left-3"><LangToggle lang={lang} /></div>
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md border-t-4 border-[#fc950a]">
        <div className="flex flex-col items-center gap-3 mb-6">
          <Image src="/logo.png" alt="مايتي هاندز" width={120} height={104} priority className="h-auto w-28" />
          <h1 className="text-lg font-semibold text-[#260b14]">تسجيل الدخول</h1>
        </div>
        <ActionForm action={loginAction} submitLabel="دخول" resetOnSuccess={false} className="flex flex-col gap-4">
          <Field label="البريد الإلكتروني" name="email" type="email" required />
          <Field label="كلمة المرور" name="password" type="password" required />
        </ActionForm>
        <p className="mt-4 text-sm text-center"><Link href="/forgot" className="text-[#3b4a7a] underline">نسيت كلمة المرور؟</Link></p>
        <p className="mt-2 text-sm text-center">ما عندك حساب؟ <Link href="/request-account" className="text-[#3b4a7a] underline">اطلب حساب جديد</Link></p>
      </div>
    </main>
  );
}
