import { exportPeopleXlsx } from "@/app/(app)/people/actions";
import { Unauthenticated } from "@/lib/guard";

export async function GET(req: Request) {
  const u = new URL(req.url);
  try {
    const buf = await exportPeopleXlsx({ q: u.searchParams.get("q") ?? undefined, kind: u.searchParams.get("kind") ?? undefined, status: u.searchParams.get("status") ?? undefined, city: u.searchParams.get("city") ?? undefined });
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="people.xlsx"' } });
  } catch (e) {
    return new Response("غير مصرح", { status: e instanceof Unauthenticated ? 401 : 403 });
  }
}
