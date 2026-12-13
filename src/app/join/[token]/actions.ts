"use server";
import { registerViaLink } from "@/lib/join";
import type { FormState } from "@/components/ActionForm";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
export async function joinAction(token: string, _p: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "website")) return { ok: true }; // honeypot: bots fill hidden fields
  return registerViaLink(token, {
    fullName: str(fd, "fullName"), phone: str(fd, "phone"), kind: fd.get("kind") === "guide" ? "guide" : "employee",
    nationalId: str(fd, "nationalId"), nationality: str(fd, "nationality"), profession: str(fd, "profession"), birthDate: str(fd, "birthDate"), idExpiry: str(fd, "idExpiry"), photoUrl: str(fd, "photoUrl"), idPhotoUrl: str(fd, "idPhotoUrl"),
  });
}
