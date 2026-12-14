import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listTeams, createTeamAction, addTeamMemberAction, removeTeamMemberForm } from "../org/actions";
import { listProjects } from "../projects/actions";

export default async function Teams() {
  const [rows, projects] = await Promise.all([listTeams(), listProjects()]);
  return (
    <Page title="إدارة الفريق">
      <Card title="فريق جديد">
        <ActionForm action={createTeamAction}>
          <Field label="اسم الفريق" name="name" required />
          <SelectField label="المشروع" name="projectId" options={[{ value: "", label: "—" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]} />
          <PersonSelect name="leaderId" label="قائد الفريق" required={false} />
        </ActionForm>
      </Card>
      <Card title="إضافة عضو">
        {rows.length === 0 && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">ما فيه أي فريق للحين. أنشئ فريق من بطاقة «فريق جديد» فوق، وبعدها يطلع هنا.</p>}
        <ActionForm action={addTeamMemberAction}>
          <SelectField label="الفريق" name="teamId" required options={rows.map((t) => ({ value: t.id, label: t.name }))} />
          <PersonSelect />
        </ActionForm>
      </Card>
      <Table head={["الفريق", "المشروع", "القائد", "الأعضاء", ""]} rows={rows.map((t) => [t.name, t.project ?? "—", t.leader ?? "—",
        <ul key="m" className="space-y-1">{t.members.map((m) => <li key={m.id}>{m.name} <form className="inline" action={removeTeamMemberForm.bind(null, t.id, m.id)}><button className="text-red-700 text-xs underline">إزالة</button></form></li>)}</ul>, <DeleteButton key="del" kind="team" id={t.id} />])} />
    </Page>
  );
}
