import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import { Table, Badge, Field, SelectField } from "@/components/ui";
import Thumb from "@/components/Thumb";
import ActionForm from "@/components/ActionForm";
import { statusLabel, missingFields, EMPLOYMENT_LABEL } from "@/lib/recruitment";
import { selectForm, decideForm, separateForm, convertApplicantAction, fieldTourAction, nominateForm } from "./actions";
import { sendWaForm } from "./whatsapp";
import { fillTemplate, withQuestions, statusEvent, waLink, type WaEvent } from "@/lib/whatsapp";

type Row = {
  id: string; fullName: string; phone: string | null; kind: "employee" | "guide"; status: string; personId: string | null;
  nationalId: string | null; nationality: string | null; city: string | null; profession?: string | null; photoUrl?: string | null; idPhotoUrl?: string | null; vacancyId: string | null;
  birthDate?: string | null; idExpiry?: string | null; fieldDate?: string | null; fieldTime?: string | null; fieldPlace?: string | null;
  employmentType: string | null; vacancyTitle: string | null; partnerName: string | null; projectName?: string | null; endDate: string | null;
};
const tone = (s: string) => (["accepted", "nominated", "hired"].includes(s) ? "green" : s === "rejected" || s === "terminated" ? "red" : ["resigned", "ended"].includes(s) ? "gray" : "amber") as "green" | "red" | "gray" | "amber";
const link = "text-[#3b4a7a] underline";

const Reject = ({ id }: { id: string }) => <form action={decideForm.bind(null, id, "rejected")}><button className="text-red-700 underline">رفض</button></form>;

function Actions({ a }: { a: Row }) {
  if (a.kind === "guide") {
    if (a.status === "new") return <div className="flex flex-wrap gap-3"><form action={selectForm.bind(null, a.id)}><button className="text-green-700 underline">موافقة</button></form><Reject id={a.id} /></div>;
    if (["selected", "interviewed"].includes(a.status)) return <div className="flex flex-wrap gap-3"><form action={decideForm.bind(null, a.id, "accepted")}><button className="text-green-700 underline">قبول كمرشد</button></form><Reject id={a.id} /></div>;
    if (a.status === "accepted" && !a.personId) return (
      <div className="grid gap-2">
        <ActionForm action={fieldTourAction.bind(null, a.id)} submitLabel={a.fieldDate ? "تغيير الموعد" : "تحديد الجولة"} className="flex flex-wrap items-end gap-2" resetOnSuccess={false}>
          <Field label="تاريخ الجولة" name="date" type="date" required defaultValue={a.fieldDate ?? ""} />
          <Field label="الوقت" name="time" type="time" defaultValue={a.fieldTime ?? ""} />
          <Field label="المكان" name="place" defaultValue={a.fieldPlace ?? ""} />
        </ActionForm>
        <div className="flex flex-wrap gap-3">{a.fieldDate && <form action={nominateForm.bind(null, a.id)}><button className="text-green-700 underline">رجع من الجولة: رشّحه</button></form>}<Reject id={a.id} /></div>
      </div>
    );
  }
  if (["new", "selected", "interviewed"].includes(a.status)) return (
    <div className="flex flex-wrap gap-3">
      {a.status === "new" && <form action={selectForm.bind(null, a.id)}><button className={link}>اختيار للمقابلة</button></form>}
      <form action={decideForm.bind(null, a.id, "accepted")}><button className="text-green-700 underline">قبول</button></form>
      <form action={decideForm.bind(null, a.id, "rejected")}><button className="text-red-700 underline">رفض</button></form>
    </div>
  );
  if ((a.status === "accepted" || a.status === "nominated") && !a.personId) return (
    <ActionForm action={convertApplicantAction.bind(null, a.id)} submitLabel="توظيف" className="flex flex-wrap items-end gap-2">
      {!a.nationalId && <Field label="رقم الهوية" name="nationalId" required />}
      <SelectField label="نوع التوظيف" name="employmentType" required options={Object.entries(EMPLOYMENT_LABEL).map(([value, label]) => ({ value, label }))} />
    </ActionForm>
  );
  if (a.status === "hired") return (
    <div className="flex flex-wrap gap-3">
      <form action={separateForm.bind(null, a.id, "terminated")}><button className="text-red-700 underline">إنهاء الخدمة</button></form>
      <form action={separateForm.bind(null, a.id, "resigned")}><button className="text-red-700 underline">استقالة</button></form>
      <form action={separateForm.bind(null, a.id, "ended")}><button className="text-red-700 underline">انتهى العمل</button></form>
    </div>
  );
  return <span className="text-gray-400">—</span>;
}

export type WaInfo = { templates: Record<WaEvent, string>; configured: boolean; questions?: string[] };
function Wa({ a, wa }: { a: Row; wa?: WaInfo }) {
  if (!wa) return null;
  const ev = statusEvent(a.status);
  const href = waLink(a.phone, withQuestions(fillTemplate(wa.templates[ev], { name: a.fullName, link: `${process.env.APP_URL || "https://hajj-crm.vercel.app"}/card/${a.id}` }), ev, wa.questions ?? []));
  if (!href) return <span className="text-gray-400">—</span>;
  return (
    <div className="flex flex-wrap gap-3">
      <a href={href} target="_blank" rel="noreferrer" className="text-emerald-700 underline">يدوي</a>
      {wa.configured && <form action={sendWaForm.bind(null, a.id)}><button className="text-emerald-700 underline">تلقائي</button></form>}
    </div>
  );
}

export default function ApplicantTable({ rows, wa }: { rows: Row[]; wa?: WaInfo }) {
  return (
    <Table compact head={["الصورة", "الهوية", "الاسم", "الجوال", "الجنسية", "المهنة", "النوع", "الشركة / المشروع", "الملف", "الحالة", "إجراء", "واتساب", ""]} rows={rows.map((a) => [
      <Thumb key="ph" small url={a.photoUrl} alt="الصورة الشخصية" />, <Thumb key="id" small url={a.idPhotoUrl} alt="صورة الهوية" />,
      <Link key="n" href={`/recruitment/applicant/${a.id}`} className={link}>{a.fullName}</Link>,
      a.phone ?? "—", a.nationality ?? "—", a.profession ?? "—", a.kind === "guide" ? "مرشد" : "موظف", a.partnerName || a.projectName ? <span key="pp" className="whitespace-nowrap">{a.partnerName ?? "—"} / {a.projectName ?? "—"}</span> : "—",
      a.personId ? <Badge key="p" tone="green">تم إنشاؤه</Badge> : missingFields(a).length === 0 ? <Badge key="p" tone="green">مكتمل</Badge> : <span key="p" className="text-xs text-amber-700">ناقص: {missingFields(a).join("، ")}</span>,
      <Badge key="s" tone={tone(a.status)}>{statusLabel(a.status, a.kind)}{a.status === "hired" && a.employmentType ? ` - ${EMPLOYMENT_LABEL[a.employmentType]}` : ""}</Badge>,
      <Actions key="x" a={a} />, <Wa key="w" a={a} wa={wa} />,
      <DeleteButton key="del" kind="applicant" id={a.id} confirmText="حذف المتقدم نهائياً مع مواعيده ومقابلاته ورسائله؟ لا يمكن التراجع." />,
    ])} />
  );
}
