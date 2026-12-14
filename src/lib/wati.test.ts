import { describe, it, expect } from "vitest";
import { sendSessionText as _sst } from "./wati";
describe("sendSessionText", () => {
  const env = { WATI_API_ENDPOINT: "https://x.wati.io/1/", WATI_API_TOKEN: "Bearer t" };
  it("posts the text to the session endpoint", async () => {
    let url = "", auth = "";
    const f = (async (u: string, o: any) => { url = u; auth = o.headers.Authorization; return { ok: true, json: async () => ({ result: true }) }; }) as any;
    expect(await _sst("0551234567", "أسئلة", env, f)).toEqual({ ok: true });
    expect(url).toContain("/api/v1/sendSessionMessage/966551234567?messageText=");
    expect(auth).toBe("Bearer t");
  });
  it("reports a refusal", async () => {
    const f = (async () => ({ ok: true, json: async () => ({ result: false }) })) as any;
    expect((await _sst("0551234567", "x", env, f)).ok).toBe(false);
    expect((await _sst("", "x", env, f)).ok).toBe(false);
  });
});
