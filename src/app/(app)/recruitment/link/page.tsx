import { headers } from "next/headers";
import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import { listPartners } from "../../org/actions";
import { listProjects } from "../../projects/actions";
import ActionForm from "@/components/ActionForm";
import { listLinks, createLinkAction, setCapacityAction, toggleLink } from "./actions";

export default async function LinkPage() {
  const [links, partners, projs] = await Promise.all([listLinks(), listPartners(), listProjects()]);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const urlOf = (t: string) => `${proto}://${host}/join/${t}`;
  const live = links.filter((l) => l.active);
  return (
    <Page title="رابط التسجيل">
      <Card title="الروابط الفعّالة">
        {live.length ? (
          <div className="space-y-5">
            {live.map((l) => (
              <div key={l.id} className="space-y-3 border-b pb-4 last:border-0">
                <p className="text-sm font-medium">{l.kind === "guide" ? "مرشدين" : "موظفين"} · {l.partnerName ?? "بدون شركة"} · {l.projectName ?? "بدون مشروع"}</p>
                <input readOnly dir="ltr" value={urlOf(l.token)} className="w-full rounded-lg border px-3 py-2 text-sm" />
                <p className="text-sm">المسجّلون: <b>{l.used}</b> من <b>{l.capacity}</b>{l.used >= l.capacity && <Badge tone="red"> اكتمل العدد</Badge>}</p>
                <ActionForm action={setCapacityAction.bind(null, l.id)} submitLabel="تعديل العدد" resetOnSuccess={false}>
                  <Field label="العدد المسموح" name="capacity" defaultValue={String(l.capacity)} required />
                </ActionForm>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-gray-600">لا يوجد رابط فعّال. أنشئ رابطاً جديداً.</p>}
      </Card>
      <Card title="إنشاء رابط جديد">
        <p className="mb-3 text-sm text-gray-600">لازم تحدد الشركة والمشروع، وكل متقدم يسجّل من الرابط ينربط فيهم تلقائياً. إنشاء رابط جديد لنفس الشركة والمشروع يوقف القديم.</p>
        <ActionForm action={createLinkAction} submitLabel="إنشاء الرابط">
          <SelectField label="نوع الرابط" name="kind" required options={[{ value: "guide", label: "تسجيل مرشدين" }, { value: "employee", label: "تسجيل موظفين" }]} />
          <SelectField label="الشركة" name="partnerCompanyId" required options={[{ value: "", label: "— اختر —" }, ...partners.map((c) => ({ value: c.id, label: c.name }))]} />
          <SelectField label="المشروع" name="projectId" required options={[{ value: "", label: "— اختر —" }, ...projs.map((p) => ({ value: p.id, label: p.name }))]} />
          <Field label="عدد المسجّلين المسموح" name="capacity" required placeholder="مثال: 50" />
        </ActionForm>
      </Card>
      <Table head={["الرابط", "النوع", "الشركة", "المشروع", "المسجّلون", "الحالة", ""]} rows={links.map((l) => [
        <span key="u" dir="ltr" className="text-xs">…/join/{l.token.slice(0, 6)}…</span>,
        l.kind === "guide" ? "مرشدين" : "موظفين", l.partnerName ?? "—", l.projectName ?? "—", `${l.used} / ${l.capacity}`,
        l.active ? <Badge key="a" tone="green">فعّال</Badge> : <Badge key="a" tone="gray">موقوف</Badge>,
        <form key="f" action={toggleLink.bind(null, l.id, !l.active)}><button className="text-[#3b4a7a] underline">{l.active ? "إيقاف" : "تفعيل"}</button></form>,
      ])} />
    </Page>
  );
}
