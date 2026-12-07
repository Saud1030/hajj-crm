import ActionForm from "@/components/ActionForm";
import { Field } from "@/components/ui";
import { loginAction } from "./actions";

export default function Login() {
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow space-y-5">
        <h1 className="text-xl font-semibold text-center">تسجيل الدخول</h1>
        <ActionForm action={loginAction} submitLabel="دخول" resetOnSuccess={false} className="grid gap-3">
          <Field label="البريد الإلكتروني" name="email" type="email" required />
          <Field label="كلمة المرور" name="password" type="password" required />
        </ActionForm>
      </div>
    </div>
  );
}
