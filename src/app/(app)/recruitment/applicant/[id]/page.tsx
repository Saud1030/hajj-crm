import { notFound } from "next/navigation";
import { Page, Card } from "@/components/ui";
import { PhotoBlock } from "@/components/Thumb";
import ActionForm from "@/components/ActionForm";
import ApplicantFields from "../../RegisterForm";
import { getApplicantById, updateApplicantAction } from "../../actions";
import Link from "next/link";
import { cardNo } from "@/lib/card";
import { statusLabel, missingFields } from "@/lib/recruitment";

export default async function ApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  const a = await getApplicantById((await params).id);
  if (!a) notFound();
  return (
    <Page title={`ملف المرشح: ${a.fullName}`}>
      <p className="text-sm text-gray-600">الحالة: {statusLabel(a.status, a.kind)} · البطاقة: <Link href={`/card/${a.id}`} target="_blank" className="text-[#3b4a7a] underline">{cardNo(a.id)}</Link></p>
      {missingFields(a).length > 0 ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">الملف ناقص: {missingFields(a).join("، ")}</p> : <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">الملف مكتمل</p>}
      <Card title="الصور">
        <div className="flex flex-wrap gap-6"><PhotoBlock url={a.photoUrl} label="الصورة الشخصية" /><PhotoBlock url={a.idPhotoUrl} label="صورة الهوية" /></div>
      </Card>
      <Card title="بيانات الملف الشخصي"><ActionForm action={updateApplicantAction.bind(null, a.id)}><ApplicantFields d={a} /></ActionForm></Card>
    </Page>
  );
}
