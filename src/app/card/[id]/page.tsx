import { notFound } from "next/navigation";
import { fmt12 } from "@/lib/time12";
import Link from "next/link";
import { originFromHeaders, qrSvg } from "@/lib/cardview";
import { getCard, getCardStaffInfo } from "@/lib/card";
import { getSession } from "@/lib/session";
import { statusLabel } from "@/lib/recruitment";
import IdCard from "@/components/IdCard";
import PunchButton from "@/components/PunchButton";
import { canAccess, rolesOf } from "@/lib/roles";
import CardActions from "@/components/CardActions";
import InterviewBox from "@/components/InterviewBox";
import { getMyInterview } from "@/lib/selfbook";
import { selfBookAction, identifyAction } from "./actions";
import { cookies } from "next/headers";
import { gateCookie, gateValid } from "@/lib/applicant-gate";
import ActionForm from "@/components/ActionForm";
import ApplicantShell from "@/components/ApplicantShell";
import { getLang } from "@/lib/i18n/lang";

export const metadata = { title: "بطاقة التعريف - مايتي هاندز", robots: { index: false } };
export default async function CardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const c = await getCard(id);
  if (!c) notFound();
  const url = `${await originFromHeaders()}/card/${id}`;
  const [qr, s] = await Promise.all([qrSvg(url), getSession()]);
  const staff = s && s.role !== "field" ? await getCardStaffInfo(id, s.companyId) : null;
  // Before hiring, the page belongs to the applicant: they enter their ID number first. Staff skip this.
  const unlocked = !!c.personId || !!staff || gateValid(id, (await cookies()).get(gateCookie(id))?.value);
  const iv = unlocked && c.valid && !c.personId ? await getMyInterview(id) : null;
  const isNew = (await searchParams).new === "1";
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-0"><span className="text-gray-500">{k}</span><span className="font-medium">{v || "—"}</span></div>;
  if (!unlocked) return (
    <ApplicantShell lang={await getLang()} title={c.kind === "guide" ? "دخول المرشدين" : "دخول المتقدم"} subtitle="ادخل برقم هويتك لمتابعة طلبك">
      {isNew && <p className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800">تم التسجيل، طلبك بانتظار الموافقة. احفظ هذا الرابط، وبعد الموافقة ادخل برقم هويتك لحجز موعد المقابلة.</p>}
      <ActionForm action={identifyAction.bind(null, id)} submitLabel="دخول" className="grid gap-4 [&_button]:h-14 [&_button]:w-full [&_button]:rounded-2xl [&_button]:bg-[#fc950a] [&_button]:text-lg [&_button]:font-semibold [&_button]:text-[#260b14]">
        <label className="grid gap-1.5 text-sm"><span>رقم الهوية / الإقامة <b className="text-[#fc950a]">*</b></span>
          <input name="nationalId" required inputMode="numeric" maxLength={10} dir="ltr" className="h-12 rounded-xl border border-gray-300 px-3 text-center text-lg" /></label>
      </ActionForm>
    </ApplicantShell>
  );
  return (
    <main className="min-h-screen bg-[#f6f1ea] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto grid max-w-sm gap-4 print:max-w-none">
        {isNew && <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800 print:hidden">تم التسجيل، طلبك بانتظار الموافقة. احفظ هذا الرابط، وبعد الموافقة ادخل برقم هويتك لحجز موعد المقابلة.</p>}
        {c.personId ? (
          <>
            <div className="shadow-xl print:shadow-none rounded-3xl"><IdCard c={c} qr={qr} domId="card-face" /></div>
            <CardActions targetId="card-face" url={url} fileName={`بطاقة-${c.no}`} />
          </>
        ) : (
          <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
            <h1 className="text-lg font-semibold text-[#260b14]">{c.fullName}</h1>
            <p className="mt-2 text-sm text-gray-600">{!c.valid ? "تم إغلاق هذا الطلب." : c.status === "nominated" ? "مبروك، تم ترشيحك كمرشد" : `حالة طلبك: ${statusLabel(c.status, c.kind)}`}</p>
            {c.status === "accepted" && c.kind === "guide" && c.fieldDate && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm">موعد جولتك الميدانية: <b dir="ltr">{c.fieldDate}{c.fieldTime ? ` ${fmt12(c.fieldTime)}` : ""}</b>{c.fieldPlace ? ` · ${c.fieldPlace}` : ""}</p>}
            {c.valid && <p className="mt-2 text-xs text-gray-500">تظهر بطاقتك هنا بعد اجتياز المقابلة وتوظيفك.</p>}
          </section>
        )}
        {iv && (iv.appointment || iv.canChange) && <InterviewBox data={iv} action={selfBookAction.bind(null, id)} />}
        {staff && (
          <section className="grid gap-1 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#3b4a7a]/20 print:hidden">
            <h2 className="mb-1 font-semibold text-[#3b4a7a]">بيانات للموظفين فقط</h2>
            <Row k="رقم الهوية" v={<span dir="ltr">{staff.nationalId}</span>} />
            <Row k="الجوال" v={staff.phone ? <span dir="ltr">{staff.phone}</span> : ""} />
            <Row k="الجنسية" v={staff.nationality} />
            <Row k="الحالة" v={statusLabel(staff.status, c.kind)} />
            <Row k="تاريخ التسجيل" v={new Date(staff.createdAt).toLocaleDateString("en-GB")} />
            {staff.personId && canAccess(rolesOf(s!), "attendance", "w") && <PunchButton cardId={id} />}
            <div className="pt-2 text-sm"><Link href={`/recruitment/applicant/${id}`} className="text-[#3b4a7a] underline">فتح ملف المرشح</Link>{staff.personId && <> · <Link href={`/people/${staff.personId}`} className="text-[#3b4a7a] underline">ملف الموظف</Link></>}</div>
          </section>
        )}
      </div>
    </main>
  );
}
