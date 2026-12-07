import { notFound } from "next/navigation";
import { Page, Card, Table } from "@/components/ui";
import { getMessage } from "../actions";

export default async function MessageDetail({ params }: { params: Promise<{ id: string }> }) {
  const m = await getMessage((await params).id);
  if (!m) notFound();
  return (
    <Page title="تفاصيل الرسالة">
      <Card><p className="whitespace-pre-wrap">{m.body}</p></Card>
      <Table head={["الاسم", "الجوال", "إرسال"]} rows={m.recipients.map((r) => [r.name, r.phone ?? "—",
        r.link ? <a key="a" href={r.link} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">إرسال عبر واتساب</a> : <span key="a" className="text-red-700">لا يوجد رقم صالح</span>])} />
    </Page>
  );
}
