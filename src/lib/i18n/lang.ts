import { cookies } from "next/headers";

export type Lang = "ar" | "en";
/** Current UI language from the `lang` cookie (Arabic by default). */
export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "ar";
}
