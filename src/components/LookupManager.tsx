import { Card, Table } from "./ui";
import ActionForm, { type FormState } from "./ActionForm";
import { Field } from "./ui";
import { listLookups, addLookup, deleteLookup } from "@/app/(app)/settings/lookups/actions";
import { revalidatePath } from "next/cache";

type Kind = "country" | "city" | "nationality" | "expense_category" | "title";

export default async function LookupManager({ kind, title, path }: { kind: Kind; title: string; path: string }) {
  const items = await listLookups(kind);
  async function add(_p: FormState, fd: FormData): Promise<FormState> {
    "use server";
    const r = await addLookup(kind, String(fd.get("name") ?? ""));
    if (r.ok) revalidatePath(path);
    return r;
  }
  async function del(id: string) { "use server"; await deleteLookup(id); revalidatePath(path); }
  return (
    <Card title={title}>
      <ActionForm action={add} className="flex items-end gap-3"><Field label="الاسم" name="name" required /></ActionForm>
      <Table head={["الاسم", ""]} rows={items.map((i) => [i.name, <form key="d" action={del.bind(null, i.id)}><button className="text-red-700 underline">حذف</button></form>])} />
    </Card>
  );
}
