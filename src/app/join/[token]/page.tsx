import Image from "next/image";
import { Field, SelectField } from "@/components/ui";
import LangToggle from "@/components/LangToggle";
import { getLang } from "@/lib/i18n/lang";
import ActionForm from "@/components/ActionForm";
import IdScanner from "@/components/IdScanner";
import PhotoUpload from "@/components/PhotoUpload";
import { linkByToken, linkClosedReason, joinLookups } from "@/lib/join";
import { joinAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lang = await getLang();
  const link = await linkByToken(token);
  const closed = linkClosedReason(link);
  const lk = !closed && link ? await joinLookups(link.companyId) : null;
  return (
    <main className="mx-auto max-w-lg p-4">
      <div className="mb-2 flex justify-end"><LangToggle lang={lang} /></div>
      <div className="mb-4 flex items-center justify-center rounded-xl bg-white p-3 shadow">
        <Image src="/logo.png" alt="مايتي هاندز" width={60} height={52} className="h-auto w-14" />
      </div>
      <div className="rounded-xl bg-white p-5 shadow">
        <h1 className="mb-4 text-lg font-semibold">تسجيل بيانات المرشح</h1>
        {closed || !lk ? <p className="text-red-700">{closed}</p> : (
          <ActionForm action={joinAction.bind(null, token)} submitLabel="إرسال" className="grid gap-3">
            <IdScanner />
            <Field label="الاسم الكامل" name="fullName" required />
            <Field label="رقم الجوال" name="phone" required />
            <Field label="رقم الهوية" name="nationalId" required />
            <SelectField label="النوع" name="kind" required options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
            <SelectField label="الجنسية" name="nationality" options={lk.nationalities.map((n) => ({ value: n, label: n }))} />
            <SelectField label="المدينة" name="city" options={lk.cities.map((n) => ({ value: n, label: n }))} />
            <PhotoUpload name="photoUrl" label="الصورة الشخصية" endpoint={`/api/join-upload?token=${token}`} imageOnly capture="user" required preview={false} />
            <PhotoUpload name="idPhotoUrl" label="صورة الهوية أو الإقامة" endpoint={`/api/join-upload?token=${token}`} imageOnly capture="environment" required preview={false} />
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          </ActionForm>
        )}
      </div>
    </main>
  );
}
