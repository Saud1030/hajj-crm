"use client";
/** Select-all checkbox and a confirmed delete button for a form whose rows carry input[name="ids"]. */
export default function BulkDeleteBar({ label = "تحديد الكل", button = "حذف المحدد", confirmText = "حذف المحدد نهائياً؟ لا يمكن التراجع." }: { label?: string; button?: string; confirmText?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2 shadow-sm">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" onChange={(e) => e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((c) => { c.checked = e.currentTarget.checked; })} />{label}</label>
      <button type="submit" onClick={(e) => {
        const f = e.currentTarget.form; const n = f ? f.querySelectorAll('input[name="ids"]:checked').length : 0;
        if (!n) { e.preventDefault(); alert("حدد شخصاً واحداً على الأقل"); return; }
        if (!confirm(`${confirmText} (${n})`)) e.preventDefault();
      }} className="rounded-lg bg-red-700 px-4 py-1.5 text-sm text-white">{button}</button>
    </div>
  );
}
