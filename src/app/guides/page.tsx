import ActionForm from "@/components/ActionForm";
import ApplicantShell from "@/components/ApplicantShell";
import { getLang } from "@/lib/i18n/lang";
import { guideLoginAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "دخول المرشدين - مايتي هاندز", robots: { index: false } };

const input = "h-12 rounded-xl border border-gray-300 px-3 text-center text-lg";
export default async function GuideLogin() {
  return (
    <ApplicantShell lang={await getLang()} title="دخول المرشدين" subtitle="ادخل برقم هويتك وجوالك لمتابعة طلبك">
      <ActionForm action={guideLoginAction} submitLabel="دخول" resetOnSuccess={false} className="grid gap-4 [&_button]:h-14 [&_button]:w-full [&_button]:rounded-2xl [&_button]:bg-[#fc950a] [&_button]:text-lg [&_button]:font-semibold [&_button]:text-[#260b14]">
        <label className="grid gap-1.5 text-sm"><span>رقم الهوية / الإقامة <b className="text-[#fc950a]">*</b></span>
          <input name="nationalId" required inputMode="numeric" maxLength={10} dir="ltr" className={input} /></label>
        <label className="grid gap-1.5 text-sm"><span>رقم الجوال <b className="text-[#fc950a]">*</b></span>
          <input name="phone" type="tel" required inputMode="tel" dir="ltr" placeholder="05xxxxxxxx" className={input} /></label>
      </ActionForm>
    </ApplicantShell>
  );
}
