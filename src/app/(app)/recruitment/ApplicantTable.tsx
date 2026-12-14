import Link from "next/link";
import { Table, Badge, Field, SelectField } from "@/components/ui";
import Thumb from "@/components/Thumb";
import ActionForm from "@/components/ActionForm";
import { STATUS_LABEL, EMPLOYMENT_LABEL, profileComplete } from "@/lib/recruitment";
import { selectForm, decideForm, separateForm, convertApplicantAction } from "./actions";
import { sendWaForm } from "./whatsapp";
import { fillTemplate, statusEvent, waLink, type WaEvent } from "@/lib/whatsapp";

type Row = {
  id: string; fullName: string; phone: string | null; kind: "employee" | "guide"; status: string; personId: string | null;
  nationalId: string | null; nationality: string | null; city: string | null; profession?: string | null; photoUrl?: string | null; idPhotoUrl?: string | null; vacancyId: string | null;
  employmentType: string | null; vacancyTitle: string | null; partnerName: string | null; projectName?: string | null; endDate: string | null;
};
const tone = (s: string) => (["accepted", "hired"].includes(s) ? "green" : s === "rejected" || s === "terminated" ? "red" : ["resigned", "ended"].includes(s) ? "gray" : "amber") as "green" | "red" | "gray" | "amber";
const link = "text-[#3b4a7a] underline";

function Actions({ a }: { a: Row }) {
  if (["new", "selected", "interviewed"].includes(a.status)) return (
    <div className="flex flex-wrap gap-3">
      {a.status === "new" && <form action={selectForm.bind(null, a.id)}><button className={link}>اختيار للمقابلة</button></form>}
      <form action={decideForm.bind(null, a.id, "accepted")}><button className="text-green-700 underline">قبول</button></form>
      <form action={decideForm.bind(null, a.id, "rejected")}><button className="text-red-700 underline">رفض</button></form>
    </div>
  );
  if (a.status === "accepted" && !a.personId) return (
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

export type WaInfo = { templates: Record<WaEvent, string>; configured: boolean };
function Wa({ a, wa }: { a: Row; wa?: WaInfo }) {
  if (!wa) return null;
  const href = waLink(a.phone, fillTemplate(wa.templates[statusEvent(a.status)], { name: a.fullName, link: `${process.env.APP_URL || "https://hajj-crm.vercel.app"}/card/${a.id}` }));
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
    <Table compact head={["الصورة", "الهوية", "الاسم", "الجوال", "الجنسية", "المهنة", "النوع", "الشركة / المشروع", "الملف", "الحالة", "إجراء", "واتساب"]} rows={rows.map((a) => [
      <Thumb key="ph" small url={a.photoUrl} alt="الصورة الشخصية" />, <Thumb key="id" small url={a.idPhotoUrl} alt="صورة الهوية" />,
      <Link key="n" href={`/recruitment/applicant/${a.id}`} className={link}>{a.fullName}</Link>,
      a.phone ?? "—", a.nationality ?? "—", a.profession ?? "—", a.kind === "guide" ? "مرشد" : "موظف", a.partnerName || a.projectName ? <span key="pp" className="whitespace-nowrap">{a.partnerName ?? "—"} / {a.projectName ?? "—"}</span> : "—",
      a.personId ? <Badge key="p" tone="green">تم إنشاؤه</Badge> : profileComplete(a) ? <Badge key="p" tone="green">مكتمل</Badge> : <Badge key="p" tone="amber">غير مكتمل</Badge>,
      <Badge key="s" tone={tone(a.status)}>{STATUS_LABEL[a.status]}{a.status === "hired" && a.employmentType ? ` - ${EMPLOYMENT_LABEL[a.employmentType]}` : ""}</Badge>,
      <Actions key="x" a={a} />, <Wa key="w" a={a} wa={wa} />,
    ])} />
  );
}
