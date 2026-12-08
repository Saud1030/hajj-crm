"use client";
import { normalizeDigits } from "@/lib/normalize";

/** Text input that turns Arabic-Indic digits into English digits as they are typed or filled in. */
export default function DigitInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} onInput={(e) => { const el = e.currentTarget; const v = normalizeDigits(el.value); if (v !== el.value) el.value = v; props.onInput?.(e); }} />;
}
