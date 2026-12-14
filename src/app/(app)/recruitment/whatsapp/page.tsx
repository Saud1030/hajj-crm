import { Page, Card, Table, Badge, SelectField } from "@/components/ui";
import { listPartners } from "../../org/actions";
import { listProjects } from "../../projects/actions";
import ActionForm from "@/components/ActionForm";
import { WA_EVENTS } from "@/lib/whatsapp";
import { getWaConfig, getWaLog, saveWaConfigAction, deleteWaLogForm } from "../whatsapp";

export default async function WhatsappSettings({ searchParams }: { searchParams: Promise<{ company?: string; project?: string }> }) {
  const f = await searchParams;
  const [cfg, log, partners, projects] = await Promise.all([getWaConfig(), getWaLog({ partnerCompanyId: f.company, projectId: f.project }), listPartners(), listProjects()]);
  return (
    <Page title="رسائل واتساب للمترشحين">
      <Card title="طريقة الإرسال">
        <ActionForm action={saveWaConfigAction} resetOnSuccess={false} className="grid gap-4">
          <label className="grid gap-1 text-sm"><span className="text-gray-600">الوضع</span>
            <select name="mode" defaultValue={cfg.mode} className="w-full rounded-lg border border-gray-300 px-3 py-2">
              <option value="manual">يدوي: أنا أرسل بنفسي (يفتح واتساب برسالة جاهزة)</option>
              <option value="auto">تلقائي: يرسل النظام عند اختيار المتقدم للمقابلة أو القبول أو الرفض أو حجز الموعد</option>
            </select></label>
          <p className={`rounded-lg p-3 text-sm ${cfg.configured ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
            {cfg.configured ? "ربط واتساب (Meta Cloud API) مضبوط، والإرسال التلقائي جاهز." : "ربط واتساب (Meta Cloud API) غير مضبوط بعد، فالإرسال التلقائي ما يشتغل حتى تضيف WHATSAPP_TOKEN و WHATSAPP_PHONE_ID في إعدادات Vercel. الإرسال اليدوي يشتغل بدونه."}
          </p>
          <p className="text-xs text-gray-500">تقدر تستخدم في النص: {"{الاسم} {التاريخ} {الوقت} {المكان} {الرابط}"}</p>
          {WA_EVENTS.map((e) => (
            <label key={e.key} className="grid gap-1 text-sm"><span className="text-gray-600">{e.label}</span>
              <textarea name={`tpl_${e.key}`} rows={3} defaultValue={cfg.templates[e.key]} className="w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          ))}
        </ActionForm>
      </Card>
      <Card title="آخر الرسائل">
        <form className="mb-4 grid items-end gap-3 sm:grid-cols-3">
          <SelectField label="الشركة" name="company" defaultValue={f.company} options={[{ value: "", label: "كل الشركات" }, ...partners.map((c) => ({ value: c.id, label: c.name }))]} />
          <SelectField label="المشروع" name="project" defaultValue={f.project} options={[{ value: "", label: "كل المشاريع" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]} />
          <button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">تصفية</button>
        </form>
        <Table head={["الوقت", "المتقدم", "الشركة", "الجوال", "النوع", "الوضع", "الحالة", ""]} rows={log.map((l) => [
          new Date(l.createdAt).toLocaleString("ar-SA", { timeZone: "Asia/Riyadh" }), l.name ?? "—", l.partnerName ?? "—", l.phone ?? "—", WA_EVENTS.find((e) => e.key === l.event)?.label ?? l.event,
          l.mode === "auto" ? "تلقائي" : "يدوي", l.status === "sent" ? <Badge key="s" tone="green">أُرسلت</Badge> : <Badge key="s" tone="red">فشلت{l.error ? `: ${l.error}` : ""}</Badge>,
          <form key="d" action={deleteWaLogForm.bind(null, l.id)}><button className="text-red-600 underline">حذف</button></form>])} />
      </Card>
    </Page>
  );
}
