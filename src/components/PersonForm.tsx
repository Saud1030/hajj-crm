import { Field, SelectField } from "./ui";
import PhotoUpload from "./PhotoUpload";
import { listLookups } from "@/app/(app)/settings/lookups/actions";
import type { people } from "@/db/schema";

export default async function PersonFields({ p }: { p?: typeof people.$inferSelect }) {
  const [cities, nats, titles] = await Promise.all([listLookups("city"), listLookups("nationality"), listLookups("title")]);
  const opts = (x: { name: string }[]) => x.map((i) => ({ value: i.name, label: i.name }));
  return (
    <>
      <SelectField label="النوع" name="kind" required defaultValue={p?.kind} options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
      <Field label="الاسم الكامل" name="fullName" required defaultValue={p?.fullName} />
      <Field label="رقم الهوية" name="nationalId" required defaultValue={p?.nationalId} />
      <Field label="الجوال" name="phone" defaultValue={p?.phone ?? ""} />
      <SelectField label="الجنسية" name="nationality" defaultValue={p?.nationality ?? ""} options={opts(nats)} />
      <SelectField label="المدينة" name="city" defaultValue={p?.city ?? ""} options={opts(cities)} />
      <SelectField label="المسمى الوظيفي" name="title" defaultValue={p?.title ?? ""} options={opts(titles)} />
      <SelectField label="الحالة" name="status" defaultValue={p?.status ?? "active"} options={[{ value: "active", label: "نشط" }, { value: "inactive", label: "غير نشط" }]} />
      <PhotoUpload shape="portrait" name="photoUrl" label="الصورة الشخصية" defaultValue={p?.photoUrl ?? ""} />
      <PhotoUpload shape="id" name="idPhotoUrl" label="صورة الهوية" defaultValue={p?.idPhotoUrl ?? ""} />
      <Field label="ملاحظات" name="notes" defaultValue={p?.notes ?? ""} />
    </>
  );
}
