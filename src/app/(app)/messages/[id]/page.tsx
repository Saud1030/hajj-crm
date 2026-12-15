import { notFound } from "next/navigation";
import { Page, Card, Table } from "@/components/ui";
import BroadcastButton from "@/components/BroadcastButton";
import { getMessage, sendBroadcastAction, broadcastReady } from "../actions";

export const maxDuration = 60;

export default async function MessageDetail({ params }: { params: Promise<{ id: string }> }) {
  const [m, ready] = await Promise.all([getMessage((await params).id), broadcastReady()]);
  if (!m) notFound();
  return (
    <Page title="تفاصيل الرسالة">
      <Card><p className="whitespace-pre-wrap">{m.body}</p></Card>
      {ready ? <BroadcastButton action={sendBroadcastAction.bind(null, m.id)} count={m.recipients.length} /> : <p className="text-sm text-gray-600">الإرسال بضغطة وحدة يحتاج ربط واتساب أو Wati. حالياً أرسل لكل شخص من الروابط تحت.</p>}
      <Table head={["الاسم", "الجوال", "إرسال"]} rows={m.recipients.map((r) => [r.name, r.phone ?? "—",
        r.link ? <a key="a" href={r.link} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">إرسال عبر واتساب</a> : <span key="a" className="text-red-700">لا يوجد رقم صالح</span>])} />
    </Page>
  );
}
