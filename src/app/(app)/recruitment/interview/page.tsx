import { Page, Card, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listApplicants } from "../actions";
import { listQuestions, listInterviews, interviewAction } from "../hiring";

const RES = { pass: ["green", "ناجح"], fail: ["red", "غير ناجح"], hold: ["amber", "معلّق"] } as const;
const fmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" });

export default async function Interview() {
  const [people, questions, rows] = await Promise.all([listApplicants(), listQuestions(true), listInterviews()]);
  return (
    <Page title="مقابلة مع مرشح">
      <Card title="تسجيل مقابلة">
        <ActionForm action={interviewAction} className="grid gap-3">
          <SelectField label="المرشح" name="applicantId" required options={people.filter((a) => ["new", "selected", "interviewed"].includes(a.status)).map((a) => ({ value: a.id, label: a.fullName }))} />
          {questions.length === 0 && <p className="text-sm text-gray-500">لا توجد أسئلة فعّالة؛ أضفها من «سؤال في مقابلة» أو سجّل النتيجة مباشرة.</p>}
          {questions.map((q) => (
            <div key={q.id} className="grid gap-2 sm:grid-cols-3 items-end rounded-lg border p-3">
              <span className="sm:col-span-3 text-sm font-medium">{q.question}</span>
              <SelectField label="التقييم (1-5)" name={`rating_${q.id}`} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))} />
              <label className="grid gap-1 text-sm sm:col-span-2"><span className="text-gray-600">ملاحظة</span><input name={`note_${q.id}`} className="rounded-lg border border-gray-300 px-3 py-2" /></label>
            </div>
          ))}
          <SelectField label="النتيجة" name="result" required options={[{ value: "pass", label: "ناجح" }, { value: "fail", label: "غير ناجح" }, { value: "hold", label: "معلّق" }]} />
          <label className="grid gap-1 text-sm"><span className="text-gray-600">ملاحظات عامة</span><textarea name="summary" rows={2} className="rounded-lg border border-gray-300 px-3 py-2" /></label>
        </ActionForm>
      </Card>
      <Table head={["المرشح", "النتيجة", "الدرجة", "ملاحظات", "الوقت"]} rows={rows.map((r) => [r.name, <Badge key="r" tone={RES[r.result][0]}>{RES[r.result][1]}</Badge>, r.score === null ? "—" : `${r.score}%`, r.notes ?? "—", fmt.format(r.createdAt)])} />
    </Page>
  );
}
