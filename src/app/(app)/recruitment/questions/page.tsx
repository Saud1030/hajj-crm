import { Page, Card, Field, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listQuestions, addQuestionAction, toggleQuestionForm } from "../hiring";

export default async function Questions() {
  const rows = await listQuestions();
  return (
    <Page title="سؤال في مقابلة">
      <Card title="سؤال جديد"><ActionForm action={addQuestionAction}><Field label="نص السؤال" name="question" required /></ActionForm></Card>
      <Table head={["السؤال", "الحالة", ""]} rows={rows.map((q) => [q.question, q.active ? <Badge key="a" tone="green">فعّال</Badge> : <Badge key="a" tone="gray">موقوف</Badge>,
        <form key="t" action={toggleQuestionForm.bind(null, q.id)}><button className="text-[#3b4a7a] underline">{q.active ? "إيقاف" : "تفعيل"}</button></form>])} />
    </Page>
  );
}
