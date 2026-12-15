import Link from "next/link";
import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import Stars from "@/components/Stars";
import { getSession } from "@/lib/session";
import { canAccess, hasRole, rolesOf } from "@/lib/roles";
import { todayInRiyadh } from "@/lib/expiry";
import { CRITERIA } from "@/lib/evalscore";
import { listEvaluations, ratingSummary, addEvaluationAction, deleteEvaluation } from "./actions";

const scoreOptions = [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} ${"★".repeat(n)}` }));

export default async function EvaluationsPage() {
  const [s, rows, summary] = await Promise.all([getSession(), listEvaluations(), ratingSummary()]);
  const canWrite = !!s && canAccess(rolesOf(s), "hr", "w");
  return (
    <Page title="تقييم الموظفين من الإدارة">
      {canWrite && (
        <Card title="تقييم جديد">
          <ActionForm action={addEvaluationAction}>
            <PersonSelect />
            <Field label="التاريخ" name="date" type="date" required defaultValue={todayInRiyadh()} />
            {CRITERIA.map(([k, l]) => <SelectField key={k} label={`${l} (من 5)`} name={k} required defaultValue="5" options={scoreOptions} />)}
            <Field label="ملاحظات" name="notes" />
          </ActionForm>
        </Card>
      )}
      <Card title="متوسط التقييم لكل شخص">
        <Table head={["الاسم", "المتوسط", "عدد التقييمات"]} rows={summary.map((x) => [<Link key="n" href={`/people/${x.personId}`} className="text-[#3b4a7a] underline">{x.name}</Link>, <Stars key="s" v={x.avg} />, x.count])} />
      </Card>
      <Card title="كل التقييمات">
        <Table head={["التاريخ", "الاسم", ...CRITERIA.map(([, l]) => l), "الإجمالي", "المقيِّم", "ملاحظات", ...((!!s && hasRole(s, "admin")) ? [""] : [])]} rows={rows.map((r) => [
          r.date, r.personName, r.commitment, r.performance, r.teamwork, r.behavior, <Stars key="t" v={r.total} />, r.evaluatorName, r.notes ?? "—",
          ...((!!s && hasRole(s, "admin")) ? [<form key="d" action={deleteEvaluation.bind(null, r.id)}><button className="text-red-700 underline">حذف</button></form>] : []),
        ])} />
      </Card>
    </Page>
  );
}
