import { headers } from "next/headers";
import QRCode from "qrcode";

export async function originFromHeaders() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host") ?? ""}`;
}
export const qrSvg = (url: string) => QRCode.toString(url, { type: "svg", margin: 1, width: 120, color: { dark: "#260b14", light: "#ffffff" } });
