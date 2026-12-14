import { headers } from "next/headers";

/** Caller address as set by the hosting proxy; "unknown" outside a request. */
export async function clientIp(): Promise<string> {
  try {
    const h = await headers();
    return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  } catch { return "unknown"; }
}
