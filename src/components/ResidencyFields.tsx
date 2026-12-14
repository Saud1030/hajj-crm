"use client";
import { useState } from "react";
import PhotoUpload from "./PhotoUpload";

export type ResidencyPerson = { id: string; name: string; nationalId: string; idExpiry: string | null; idPhotoUrl: string | null };

/** Person picker that fills the residency number, expiry date and document photo from the person's registered ID data. */
export default function ResidencyFields({ people }: { people: ResidencyPerson[] }) {
  const [id, setId] = useState("");
  const p = people.find((x) => x.id === id);
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  function pick(v: string) {
    setId(v);
    const x = people.find((q) => q.id === v);
    setNumber(x?.nationalId ?? ""); setExpiry(x?.idExpiry ?? "");
  }
  const cls = "w-full rounded-lg border border-gray-300 px-3 py-2";
  return (
    <>
      <label className="grid gap-1 text-sm"><span className="text-gray-600">الشخص *</span>
        <select name="personId" required value={id} onChange={(e) => pick(e.target.value)} className={cls}>
          <option value="">— اختر —</option>
          {people.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.nationalId})</option>)}
        </select></label>
      <label className="grid gap-1 text-sm"><span className="text-gray-600">رقم الإقامة *</span>
        <input name="number" required value={number} onChange={(e) => setNumber(e.target.value)} className={cls} /></label>
      <label className="grid gap-1 text-sm"><span className="text-gray-600">تاريخ الانتهاء *</span>
        <input name="expiryDate" type="date" required value={expiry} onChange={(e) => setExpiry(e.target.value)} className={cls} /></label>
      <PhotoUpload key={id} name="docUrl" label="صورة الإقامة" defaultValue={p?.idPhotoUrl ?? ""} />
      {p && <p className="text-xs text-gray-500 sm:col-span-2">تعبّت البيانات من هوية الشخص المسجلة. تأكد منها أو عدّلها قبل الحفظ.</p>}
    </>
  );
}
