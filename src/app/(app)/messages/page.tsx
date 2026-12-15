export const maxDuration = 60;
import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import { Page, Card, SelectField, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listMessages, sendMessageAction, broadcastReady } from "./actions";
import { listProjects } from "../projects/actions";
import { listCommunications, logCommunicationAction } from "../tasks/actions";
import { Field } from "@/components/ui";

const AUD: Record<string, string> = { all: "الجميع", employee: "الموظفون", guide: "المرشدون", person: "شخص محدد" };
const fmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" });

export default async function Messages() {
  const [rows, comms, ready, projects] = await Promise.all([listMessages(), listCommunications(), broadcastReady(), listProjects().catch(() => [])]);
  return (
    <Page title="إرسال رسائل">
      <Card title="رسالة جديدة">
        <p className="sm:col-span-2 text-sm text-gray-600 mb-2">اختر الفئة والمشروع (اختياري) واكتب الرسالة. تُحفظ في السجل، وتُرسل للجميع بضغطة وحدة إذا الإرسال التلقائي مفعّل، وإلا تفتح صفحتها وترسل لكل شخص برابط واتساب جاهز.</p>
        <ActionForm action={sendMessageAction} submitLabel="حفظ وإرسال" >
          <SelectField label="المستلمون" name="audience" required options={Object.entries(AUD).map(([value, label]) => ({ value, label }))} />
          <SelectField label="المشروع (اختياري: يقتصر على العاملين فيه)" name="projectId" options={projects.map((p) => ({ value: p.id, label: p.name }))} />
          <PersonSelect required={false} label="الشخص (عند اختيار شخص محدد)" />
          <label className="sm:col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="sendNow" disabled={!ready} defaultChecked={ready} /> {ready ? "إرسال للجميع فوراً بعد الحفظ" : "الإرسال الفوري غير مفعّل (يلزم ربط واتساب أو Wati)، تُحفظ الرسالة وترسل بالروابط"}</label>
          <label className="sm:col-span-2 block text-sm">نص الرسالة<textarea name="body" required rows={4} className="mt-1 w-full rounded-lg border p-2" /></label>
        </ActionForm>
      </Card>
      <Table head={["الوقت", "المستلمون", "العدد", "النص", ""]} rows={rows.map((m) => [fmt.format(m.createdAt), AUD[m.audience], m.recipientIds.length, m.body.slice(0, 60), <span key="l" className="flex gap-3"><Link className="text-[#3b4a7a] underline" href={`/messages/${m.id}`}>فتح وإرسال</Link><DeleteButton kind="message" id={m.id} /></span>])} />
      <Card title="تسجيل تواصل">
        <ActionForm action={logCommunicationAction}><PersonSelect /><Field label="الملاحظة" name="note" required /></ActionForm>
      </Card>
      <Table head={["الشخص", "الملاحظة", "الوقت", ""]} rows={comms.map((c) => [c.personName, c.note, fmt.format(c.createdAt), <DeleteButton key="del" kind="communication" id={c.id} />])} />
    </Page>
  );
}
