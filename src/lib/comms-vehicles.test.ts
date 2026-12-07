import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { makeTestDb, seedCompany } from "./testdb";
import { setSessionOverride } from "./session";
import { createPerson } from "@/app/(app)/people/actions";
import { toWhatsappNumber } from "./phone";
import { sendMessage, getMessage, listMessages } from "@/app/(app)/messages/actions";
import { addVehicle, listVehicles, setMaintenance } from "@/app/(app)/vehicles/actions";
import { deliver, receiveVehicle, listHandovers } from "@/app/(app)/handovers/actions";

let a: string; let b: string; let g: string; let e: string; let pb: string;
const s = (companyId: string) => ({ userId: "00000000-0000-0000-0000-000000000001", companyId, role: "admin" as const, name: "t" });
beforeAll(async () => {
  const d = await makeTestDb(); a = await seedCompany(d, "A"); b = await seedCompany(d, "B");
  setSessionOverride(s(a));
  g = (await createPerson({ kind: "guide", fullName: "مرشد", nationalId: "1", phone: "0501234567" }) as { id: string }).id;
  e = (await createPerson({ kind: "employee", fullName: "موظف", nationalId: "2" }) as { id: string }).id;
  setSessionOverride(s(b)); pb = (await createPerson({ kind: "guide", fullName: "غريب", nationalId: "3" }) as { id: string }).id;
});
afterEach(() => setSessionOverride(undefined));

describe("phone", () => {
  it("normalizes Saudi numbers", () => {
    expect(toWhatsappNumber("0501234567")).toBe("966501234567");
    expect(toWhatsappNumber("٠٥٠١٢٣٤٥٦٧")).toBe("966501234567");
    expect(toWhatsappNumber("+966 50 123 4567")).toBe("966501234567");
    expect(toWhatsappNumber("123")).toBeNull();
    expect(toWhatsappNumber(null)).toBeNull();
  });
});
describe("messages", () => {
  it("targets audiences, builds links, stays company-scoped", async () => {
    setSessionOverride(s(a));
    expect((await sendMessage({ audience: "all", body: " " })).ok).toBe(false);
    const r = await sendMessage({ audience: "guide", body: "مرحبا" });
    expect(r.ok && r.count).toBe(1);
    const m = (await getMessage((r as { id: string }).id))!;
    expect(m.recipients[0].link).toBe("https://wa.me/966501234567?text=" + encodeURIComponent("مرحبا"));
    const all = await sendMessage({ audience: "all", body: "x" });
    expect(all.ok && all.count).toBe(2);
    expect((await getMessage((all as { id: string }).id))!.recipients.find((x) => x.id === e)!.link).toBeNull();
    expect((await sendMessage({ audience: "person", personId: pb, body: "x" })).ok).toBe(false);
    setSessionOverride(s(b));
    expect(await listMessages()).toEqual([]);
    expect(await getMessage((r as { id: string }).id)).toBeNull();
  });
});
describe("vehicles and handovers", () => {
  it("rejects duplicate plates, enforces availability, tracks holder", async () => {
    setSessionOverride(s(a));
    expect((await addVehicle({ plate: "", kind: "حافلة" })).ok).toBe(false);
    expect((await addVehicle({ plate: "أ ب ج 123", kind: "حافلة" })).ok).toBe(true);
    expect((await addVehicle({ plate: "أ ب ج 123", kind: "كوستر" })).ok).toBe(false);
    const [v] = await listVehicles();
    expect((await receiveVehicle({ vehicleId: v.id })).ok).toBe(false);
    expect((await deliver({ personId: pb, vehicleId: v.id })).ok).toBe(false);
    expect((await deliver({ personId: g, vehicleId: v.id, date: "2026-12-07" })).ok).toBe(true);
    expect((await deliver({ personId: e, vehicleId: v.id })).ok).toBe(false);
    expect((await setMaintenance(v.id, true), (await listVehicles())[0].status)).toBe("assigned");
    expect((await receiveVehicle({ vehicleId: v.id, date: "2026-12-08" })).ok).toBe(true);
    const hs = await listHandovers();
    expect(hs.map((h) => h.kind).sort()).toEqual(["delivery", "receipt"]);
    expect(hs.every((h) => h.personName === "مرشد")).toBe(true);
    expect((await deliver({ personId: e, itemName: "جهاز لاسلكي" })).ok).toBe(true);
    expect((await deliver({ personId: e })).ok).toBe(false);
    setSessionOverride(s(b));
    expect(await listVehicles()).toEqual([]);
    expect((await deliver({ personId: pb, vehicleId: v.id })).ok).toBe(false);
  });
});
