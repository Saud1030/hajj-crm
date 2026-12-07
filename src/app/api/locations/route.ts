import { latestLocations } from "@/app/(app)/attendance/map/actions";

export async function GET() {
  try { return Response.json(await latestLocations()); }
  catch { return Response.json({ error: "غير مصرح" }, { status: 401 }); }
}
