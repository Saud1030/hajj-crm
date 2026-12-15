import { hasRole } from "@/lib/roles";
import Link from "next/link";
import { Page, Card, Table, Badge } from "@/components/ui";
import Thumb from "@/components/Thumb";
import ActionForm from "@/components/ActionForm";
import PersonFields from "@/components/PersonForm";
import BulkDeleteBar from "@/components/BulkDeleteBar";
import { getSession } from "@/lib/session";
import { searchPeople, createPersonAction, deleteSelectedPeopleForm } from "./actions";

export default async function PeoplePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const rows = await searchPeople({ q: sp.q, kind: sp.kind, status: sp.status, city: sp.city });
  const sess = await getSession(); const isAdmin = !!sess && hasRole(sess, "admin");
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <Page title="الموظفون" actions={<a href={`/api/export/people?${qs}`} className="rounded-lg border border-[#3b4a7a] px-4 py-2 text-[#3b4a7a]">تصدير Excel</a>}>
      <Card>
        <form className="flex flex-wrap gap-3 items-end">
          <input name="q" defaultValue={sp.q} placeholder="بحث بالاسم أو الهوية أو الجوال" className="rounded-lg border px-3 py-2 w-72" />
          <select name="kind" defaultValue={sp.kind ?? ""} className="rounded-lg border px-3 py-2 bg-white"><option value="">الكل</option><option value="employee">موظف</option><option value="guide">مرشد</option></select>
          <select name="status" defaultValue={sp.status ?? ""} className="rounded-lg border px-3 py-2 bg-white"><option value="">كل الحالات</option><option value="active">نشط</option><option value="inactive">غير نشط</option></select>
          <button className="rounded-lg bg-[#3b4a7a] px-5 py-2 text-white">بحث</button>
        </form>
      </Card>
      <form action={deleteSelectedPeopleForm} className="grid gap-3">
      {isAdmin && <BulkDeleteBar confirmText="حذف الموظفين المحددين نهائياً مع كل بياناتهم (حضور، إقامات، عقود...)؟ لا يمكن التراجع." />}
      <Table head={[...(isAdmin ? [""] : []), "الصورة", "الهوية", "الاسم", "النوع", "رقم الهوية", "الجوال", "المدينة", "الحالة"]} rows={rows.map((p) => [
        ...(isAdmin ? [<input key="c" type="checkbox" name="ids" value={p.id} aria-label="تحديد" />] : []),
        <Thumb key="ph" url={p.photoUrl} alt="الصورة الشخصية" />, <Thumb key="id" url={p.idPhotoUrl} alt="صورة الهوية" />,
        <Link key="n" href={`/people/${p.id}`} className="text-[#3b4a7a] underline">{p.fullName}</Link>,
        p.kind === "guide" ? "مرشد" : "موظف", p.nationalId, p.phone ?? "—", p.city ?? "—",
        <Badge key="s" tone={p.status === "active" ? "green" : "gray"}>{p.status === "active" ? "نشط" : "غير نشط"}</Badge>,
      ])} />
      </form>
      <Card title="إضافة شخص">
        <ActionForm action={createPersonAction}><PersonFields /></ActionForm>
      </Card>
    </Page>
  );
}
