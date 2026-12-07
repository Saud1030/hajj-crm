import { notFound } from "next/navigation";
import { Page, Card } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import ApplicantFields from "../../RegisterForm";
import { getApplicantById, updateApplicantAction } from "../../actions";
import { STATUS_LABEL } from "@/lib/recruitment";

export default async function ApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  const a = await getApplicantById((await params).id);
  if (!a) notFound();
  return (
    <Page title={`ملف المرشح: ${a.fullName}`}>
      <p className="text-sm text-gray-600">الحالة: {STATUS_LABEL[a.status]}</p>
      <Card title="بيانات الملف الشخصي"><ActionForm action={updateApplicantAction.bind(null, a.id)}><ApplicantFields d={a} /></ActionForm></Card>
    </Page>
  );
}
