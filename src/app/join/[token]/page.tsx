import { JField, Step } from "@/components/join-ui";
import ApplicantShell from "@/components/ApplicantShell";
import { getLang } from "@/lib/i18n/lang";
import JoinForm from "@/components/JoinForm";
import IdScanner from "@/components/IdScanner";
import PhotoUpload from "@/components/PhotoUpload";
import { linkByToken, linkClosedReason } from "@/lib/join";
import { joinAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lang = await getLang();
  const link = await linkByToken(token);
  const closed = linkClosedReason(link);
  const endpoint = `/api/join-upload?token=${token}`;
  return (
    <ApplicantShell lang={lang} title={link?.kind === "guide" ? "تسجيل المرشدين" : "أهلاً بك في موسم الحج"} subtitle="سجّل بياناتك للانضمام إلى فريق مايتي هاندز">
          {closed || !link ? (
            <div className="grid place-items-center gap-3 py-8 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-red-50 text-3xl" aria-hidden>🔒</span>
              <p className="font-medium text-red-700">{closed}</p>
            </div>
          ) : (
            <JoinForm action={joinAction.bind(null, token)} submitLabel="إرسال">
              <Step n={1} title="أرفق الإقامة أو الهوية"><IdScanner card uploadEndpoint={endpoint} /></Step>
              <Step n={2} title="بيانات الهوية (تتعبّى تلقائياً)">
                <JField label="الاسم الكامل" name="fullName" required />
                <JField label="رقم الهوية" name="nationalId" required inputMode="numeric" />
                <JField label="الجنسية" name="nationality" />
                <JField label="المهنة" name="profession" />
                <JField label="تاريخ الميلاد" name="birthDate" type="date" />
                <JField label="تاريخ انتهاء الهوية" name="idExpiry" type="date" />
              </Step>
              <Step n={3} title="بياناتك">
                <JField label="رقم الجوال" name="phone" required type="tel" inputMode="tel" />
              </Step>
              <Step n={4} title="صورتك الشخصية">
                <PhotoUpload card shape="portrait" name="photoUrl" label="الصورة الشخصية" endpoint={endpoint} imageOnly capture="user" required preview={false} hint="صورة واضحة للوجه، تُقصّ تلقائياً 4×4" />
              </Step>
              <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            </JoinForm>
          )}
    </ApplicantShell>
  );
}
