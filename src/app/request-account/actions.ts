"use server";
import { submitAccountRequest } from "@/lib/accounts";
import type { FormState } from "@/components/ActionForm";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
export async function requestAccountAction(_p: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "website")) return { ok: true }; // honeypot
  return submitAccountRequest({ name: str(fd, "name"), email: str(fd, "email"), phone: str(fd, "phone"), password: str(fd, "password") });
}
