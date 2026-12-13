import { Field, SelectField } from "@/components/ui";
import PhotoUpload from "@/components/PhotoUpload";
import { listLookups } from "../settings/lookups/actions";

/** Fields shared by candidate registration and profile editing. */
export default async function ApplicantFields({ d }: { d?: { fullName?: string; phone?: string | null; kind?: string; nationalId?: string | null; nationality?: string | null; city?: string | null; profession?: string | null; birthDate?: string | null; idExpiry?: string | null; notes?: string | null; photoUrl?: string | null; idPhotoUrl?: string | null } }) {
  const [nat, cities] = await Promise.all([listLookups("nationality"), listLookups("city")]);
  return (
    <>
      <Field label="الاسم" name="fullName" required defaultValue={d?.fullName} />
      <Field label="الجوال" name="phone" defaultValue={d?.phone ?? undefined} />
      <SelectField label="النوع" name="kind" required defaultValue={d?.kind} options={[{ value: "employee", label: "موظف" }, { value: "guide", label: "مرشد" }]} />
      <Field label="رقم الهوية" name="nationalId" defaultValue={d?.nationalId ?? undefined} />
      <SelectField label="الجنسية" name="nationality" defaultValue={d?.nationality ?? undefined} options={nat.map((n) => ({ value: n.name, label: n.name }))} />
      <SelectField label="المدينة" name="city" defaultValue={d?.city ?? undefined} options={cities.map((n) => ({ value: n.name, label: n.name }))} />
      <Field label="المهنة" name="profession" defaultValue={d?.profession ?? undefined} />
      <Field label="تاريخ الميلاد" name="birthDate" type="date" defaultValue={d?.birthDate ?? undefined} />
      <Field label="تاريخ انتهاء الهوية" name="idExpiry" type="date" defaultValue={d?.idExpiry ?? undefined} />
      <PhotoUpload name="photoUrl" label="الصورة الشخصية" defaultValue={d?.photoUrl ?? ""} />
      <PhotoUpload name="idPhotoUrl" label="صورة الهوية" defaultValue={d?.idPhotoUrl ?? ""} />
      <Field label="ملاحظات" name="notes" defaultValue={d?.notes ?? undefined} />
    </>
  );
}
