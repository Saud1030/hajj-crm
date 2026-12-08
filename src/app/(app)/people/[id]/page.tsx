import { notFound, redirect } from "next/navigation";
import { Page, Card } from "@/components/ui";
import { PhotoBlock } from "@/components/Thumb";
import ActionForm from "@/components/ActionForm";
import PersonFields from "@/components/PersonForm";
import { getPerson, updatePersonAction, deletePerson } from "../actions";
import TrackLink from "@/components/TrackLink";
import { getSession } from "@/lib/session";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPerson(id);
  if (!p) notFound();
  const s = await getSession();
  async function del() { "use server"; await deletePerson(id); redirect("/people"); }
  return (
    <Page title={p.fullName}>
      <Card title="الصور">
        <div className="flex flex-wrap gap-6"><PhotoBlock url={p.photoUrl} label="الصورة الشخصية" /><PhotoBlock url={p.idPhotoUrl} label="صورة الهوية" /></div>
      </Card>
      <Card title="البيانات"><ActionForm action={updatePersonAction.bind(null, id)} resetOnSuccess={false}><PersonFields p={p} /></ActionForm></Card>
      <Card title="رابط التتبع (حضور وGPS من الجوال)"><TrackLink personId={id} token={p.trackToken} /></Card>
      {s?.role === "admin" && <form action={del}><button className="rounded-lg bg-red-700 px-5 py-2 text-white">حذف الشخص</button></form>}
    </Page>
  );
}
