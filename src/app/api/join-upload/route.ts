import { put } from "@vercel/blob";
import { linkByToken, linkClosedReason } from "@/lib/join";
import { fileUrl, safeName } from "@/lib/files";

/** Public photo upload for the registration link: only while the link is open, images only. */
export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const link = await linkByToken(token);
  if (linkClosedReason(link) || !link) return Response.json({ error: "الرابط غير صالح أو اكتمل العدد" }, { status: 403 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "رفع الصور غير مفعّل بعد" }, { status: 503 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "لا يوجد ملف" }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: "يجب أن يكون الملف صورة" }, { status: 400 });
  if (file.size > 6 * 1024 * 1024) return Response.json({ error: "الحجم الأقصى 6 ميجا" }, { status: 400 });
  const blob = await put(`${link.companyId}/join/${Date.now()}-${safeName(file.name)}`, file, { access: "private", addRandomSuffix: true });
  return Response.json({ url: fileUrl(blob.pathname) });
}
