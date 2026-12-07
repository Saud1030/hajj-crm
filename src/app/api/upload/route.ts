import { put } from "@vercel/blob";
import { getSession } from "@/lib/session";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return Response.json({ error: "سجّل الدخول أولاً" }, { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "رفع الملفات غير مفعّل بعد" }, { status: 503 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "لا يوجد ملف" }, { status: 400 });
  if (file.size > 8 * 1024 * 1024) return Response.json({ error: "الحجم الأقصى 8 ميجا" }, { status: 400 });
  const blob = await put(`${s.companyId}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`, file, { access: "public" });
  return Response.json({ url: blob.url });
}
