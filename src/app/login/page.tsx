import Image from "next/image";
import ActionForm from "@/components/ActionForm";
import { Field } from "@/components/ui";
import { loginAction } from "./actions";

export default function Login() {
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md border-t-4 border-[#fc950a]">
        <div className="flex flex-col items-center gap-3 mb-6">
          <Image src="/logo.png" alt="مايتي هاندز" width={120} height={104} priority className="h-auto w-28" />
          <h1 className="text-lg font-semibold text-[#260b14]">نظام إدارة الموظفين والمرشدين</h1>
          <p className="text-sm text-gray-500">تسجيل الدخول</p>
        </div>
        <ActionForm action={loginAction} submitLabel="دخول" resetOnSuccess={false} className="flex flex-col gap-4">
          <Field label="البريد الإلكتروني" name="email" type="email" required />
          <Field label="كلمة المرور" name="password" type="password" required />
        </ActionForm>
      </div>
    </main>
  );
}
