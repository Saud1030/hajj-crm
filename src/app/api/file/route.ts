import { get } from "@vercel/blob";
import { getSession } from "@/lib/session";

export async function GET(req: Request) {
  const s = await getSession();
  if (!s || s.role === "field") return new Response("Unauthorized", { status: 401 });
  const p = new URL(req.url).searchParams.get("p") ?? "";
  if (!p.startsWith(`${s.companyId}/`) || p.includes("..")) return new Response("Not found", { status: 404 });
  try {
    const r = await get(p, { access: "private" });
    if (!r || r.statusCode !== 200) return new Response("Not found", { status: 404 });
    return new Response(r.stream, { headers: { "Content-Type": r.blob.contentType, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
