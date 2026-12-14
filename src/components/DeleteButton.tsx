"use client";
import { deleteRecordForm } from "@/app/(app)/delete-actions";

/** Red "حذف" link that asks for confirmation, then deletes the record through the shared server action. */
export default function DeleteButton({ kind, id, text = "حذف", confirmText = "حذف نهائي؟ لا يمكن التراجع." }: { kind: string; id: string; text?: string; confirmText?: string }) {
  return (
    <form action={deleteRecordForm.bind(null, kind, id)} onSubmit={(e) => { if (!confirm(confirmText)) e.preventDefault(); }}>
      <button className="text-red-600 underline">{text}</button>
    </form>
  );
}
