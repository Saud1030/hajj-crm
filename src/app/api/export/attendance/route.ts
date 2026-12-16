import { exportAttendanceXlsx } from "@/app/(app)/attendance/actions";
import { Unauthenticated } from "@/lib/guard";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const from = u.searchParams.get("from") ?? "", to = u.searchParams.get("to") || undefined;
  try {
    const buf = await exportAttendanceXlsx({ from, to });
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="attendance-${from}${to && to !== from ? `_${to}` : ""}.xlsx"` } });
  } catch (e) {
    if (e instanceof Unauthenticated) return new Response("غير مصرح", { status: 401 });
    return e instanceof Error && e.message === "تاريخ غير صحيح" ? new Response(e.message, { status: 400 }) : new Response("غير مصرح", { status: 403 });
  }
}
