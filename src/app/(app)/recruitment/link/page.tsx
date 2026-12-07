import { headers } from "next/headers";
import { Page, Card, Field, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listLinks, createLinkAction, setCapacityAction, toggleLink } from "./actions";

export default async function LinkPage() {
  const links = await listLinks();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const urlOf = (t: string) => `${proto}://${host}/join/${t}`;
  const live = links.find((l) => l.active);
  return (
    <Page title="رابط التسجيل">
      <Card title="الرابط الحالي">
        {live ? (
          <div className="space-y-3">
            <input readOnly dir="ltr" value={urlOf(live.token)} className="w-full rounded-lg border px-3 py-2 text-sm" />
            <p className="text-sm">المسجّلون: <b>{live.used}</b> من <b>{live.capacity}</b>{live.used >= live.capacity && <Badge tone="red"> اكتمل العدد</Badge>}</p>
            <ActionForm action={setCapacityAction.bind(null, live.id)} submitLabel="تعديل العدد" resetOnSuccess={false}>
              <Field label="العدد المسموح" name="capacity" defaultValue={String(live.capacity)} required />
            </ActionForm>
          </div>
        ) : <p className="text-sm text-gray-600">لا يوجد رابط فعّال. أنشئ رابطاً جديداً.</p>}
      </Card>
      <Card title="إنشاء رابط جديد">
        <p className="mb-3 text-sm text-gray-600">إنشاء رابط جديد يوقف الرابط القديم تلقائياً.</p>
        <ActionForm action={createLinkAction} submitLabel="إنشاء الرابط">
          <Field label="عدد المسجّلين المسموح" name="capacity" required placeholder="مثال: 50" />
        </ActionForm>
      </Card>
      <Table head={["الرابط", "المسجّلون", "الحالة", ""]} rows={links.map((l) => [
        <span key="u" dir="ltr" className="text-xs">…/join/{l.token.slice(0, 6)}…</span>,
        `${l.used} / ${l.capacity}`,
        l.active ? <Badge key="a" tone="green">فعّال</Badge> : <Badge key="a" tone="gray">موقوف</Badge>,
        <form key="f" action={toggleLink.bind(null, l.id, !l.active)}><button className="text-[#3b4a7a] underline">{l.active ? "إيقاف" : "تفعيل"}</button></form>,
      ])} />
    </Page>
  );
}
