import { put } from "@vercel/blob";
import { getSession } from "@/lib/session";
import { fileUrl, safeName } from "@/lib/files";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role === "field") return Response.json({ error: "سجّل الدخول أولاً" }, { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "رفع الملفات غير مفعّل بعد" }, { status: 503 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "لا يوجد ملف" }, { status: 400 });
  if (!/^image\/|^application\/pdf$/.test(file.type)) return Response.json({ error: "نوع الملف غير مدعوم" }, { status: 400 });
  if (file.size > 8 * 1024 * 1024) return Response.json({ error: "الحجم الأقصى 8 ميجا" }, { status: 400 });
  const blob = await put(`${s.companyId}/${Date.now()}-${safeName(file.name)}`, file, { access: "private", addRandomSuffix: true });
  return Response.json({ url: fileUrl(blob.pathname) });
}
