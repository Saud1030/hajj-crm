import { Page, Card, Field, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listQuestions, addQuestionAction, deleteQuestionForm } from "../hiring";

export default async function Questions() {
  const rows = await listQuestions();
  return (
    <Page title="أسئلة المقابلة">
      <Card title="سؤال جديد"><ActionForm action={addQuestionAction}><Field label="نص السؤال" name="question" required /></ActionForm></Card>
      <p className="text-xs text-gray-500">هذه الأسئلة تُرسل للمتقدم مع رسالة المقابلة، وتظهر في نموذج التقييم.</p>
      <Table head={["السؤال", ""]} rows={rows.map((q) => [q.question,
        <form key="d" action={deleteQuestionForm.bind(null, q.id)}><button className="text-red-600 underline">حذف</button></form>])} />
    </Page>
  );
}
