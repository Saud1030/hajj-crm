import { get } from "@vercel/blob";
import { getCard } from "@/lib/card";

/** Serves only the personal photo of one card (never the ID photo), so the public card page can show it. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await getCard((await params).id);
  const m = c?.photoUrl ? /^\/api\/file\?p=([^&]+)$/.exec(c.photoUrl) : null;
  if (!m) return new Response("Not found", { status: 404 });
  try {
    const p = decodeURIComponent(m[1]);
    const r = await get(p, { access: "private" });
    if (!r || r.statusCode !== 200) return new Response("Not found", { status: 404 });
    return new Response(r.stream, { headers: { "Content-Type": r.blob.contentType, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
