import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { Field } from "@/components/ui";
import { forgotAction } from "../login/actions";

export default function Forgot() {
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md border-t-4 border-[#fc950a]">
        <h1 className="mb-2 text-center text-lg font-semibold text-[#260b14]">استعادة كلمة المرور</h1>
        <p className="mb-5 text-center text-sm text-gray-600">اكتب بريدك، ويوصل طلبك للمدير ليعطيك كلمة مرور جديدة.</p>
        <ActionForm action={forgotAction} submitLabel="إرسال الطلب" className="flex flex-col gap-4">
          <Field label="البريد الإلكتروني" name="email" type="email" required />
        </ActionForm>
        <p className="mt-4 text-center text-sm"><Link href="/login" className="text-[#3b4a7a] underline">رجوع لتسجيل الدخول</Link></p>
      </div>
    </main>
  );
}
