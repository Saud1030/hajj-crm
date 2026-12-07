"use client";
import { useEffect } from "react";
import { toEnglish } from "@/lib/i18n/translate";

const ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE"]);

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const n = root as Text, v = n.nodeValue ?? "", t = toEnglish(v);
    if (t !== v) n.nodeValue = t;
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP.has(el.tagName)) return;
  for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const t = toEnglish(v); if (t !== v) el.setAttribute(a, t); } }
  if (el.tagName === "INPUT") { const i = el as HTMLInputElement; if (["submit", "button"].includes(i.type) && i.value) i.value = toEnglish(i.value); }
  el.childNodes.forEach(walk);
}

/** Mounted only when the language cookie is "en": translates the Arabic UI in place and keeps up with React updates. */
export default function LangTranslator() {
  useEffect(() => {
    const html = document.documentElement;
    walk(document.body);
    html.setAttribute("data-t", "1");
    const mo = new MutationObserver((muts) => {
      mo.disconnect();
      for (const m of muts) {
        if (m.type === "characterData") walk(m.target);
        else if (m.type === "attributes") walk(m.target);
        else m.addedNodes.forEach(walk);
      }
      mo.observe(document.body, opts);
    });
    const opts: MutationObserverInit = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
    mo.observe(document.body, opts);
    return () => mo.disconnect();
  }, []);
  return null;
}
