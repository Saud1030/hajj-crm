import { notFound, redirect } from "next/navigation";
import { Page, Card } from "@/components/ui";
import { PhotoBlock } from "@/components/Thumb";
import ActionForm from "@/components/ActionForm";
import PersonFields from "@/components/PersonForm";
import { getPerson, updatePersonAction, deletePerson } from "../actions";
import TrackLink from "@/components/TrackLink";
import { getSession } from "@/lib/session";
import Link from "next/link";
import Stars from "@/components/Stars";
import { Table } from "@/components/ui";
import { canAccess, hasRole, rolesOf } from "@/lib/roles";
import { listEvaluations } from "../../evaluations/actions";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPerson(id);
  if (!p) notFound();
  const s = await getSession();
  const evals = s && canAccess(rolesOf(s), "hr", "r") ? await listEvaluations(id) : [];
  const avg = evals.length ? Math.round((evals.reduce((t, e) => t + e.total, 0) / evals.length) * 10) / 10 : 0;
  async function del() { "use server"; await deletePerson(id); redirect("/people"); }
  return (
    <Page title={p.fullName}>
      <Card title="الصور">
        <div className="flex flex-wrap gap-6"><PhotoBlock url={p.photoUrl} label="الصورة الشخصية" /><PhotoBlock url={p.idPhotoUrl} label="صورة الهوية" /></div>
      </Card>
      <Card title="البيانات"><ActionForm action={updatePersonAction.bind(null, id)} resetOnSuccess={false}><PersonFields p={p} /></ActionForm></Card>
      <Card title={`التقييمات من الإدارة (${evals.length})`}>
        {evals.length ? <>
          <p className="mb-3 text-sm">المتوسط العام: <Stars v={avg} /></p>
          <Table head={["التاريخ", "الالتزام", "الأداء", "التعاون", "السلوك", "الإجمالي", "المقيِّم", "ملاحظات"]} rows={evals.map((e) => [e.date, e.commitment, e.performance, e.teamwork, e.behavior, <Stars key="t" v={e.total} />, e.evaluatorName, e.notes ?? "—"])} />
        </> : <p className="text-sm text-gray-500">ما فيه تقييمات بعد.</p>}
        {s && canAccess(rolesOf(s), "hr", "w") && <Link href="/evaluations" className="mt-3 inline-block text-sm text-[#3b4a7a] underline">إضافة تقييم</Link>}
      </Card>
      <Card title="رابط التتبع (حضور وGPS من الجوال)"><TrackLink personId={id} token={p.trackToken} /></Card>
      {(!!s && hasRole(s, "admin")) && <form action={del}><button className="rounded-lg bg-red-700 px-5 py-2 text-white">حذف الشخص</button></form>}
    </Page>
  );
}
