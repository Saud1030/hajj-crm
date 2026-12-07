import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import bcrypt from "bcryptjs";
import * as schema from "../db/schema";

const { HAJJ_DATABASE_URL: DATABASE_URL, SEED_EMAIL, SEED_PASSWORD, SEED_COMPANY = "مايتي هاندز", SEED_NAME = "المدير" } = process.env;
if (!DATABASE_URL || !SEED_EMAIL || !SEED_PASSWORD) throw new Error("Set HAJJ_DATABASE_URL, SEED_EMAIL, SEED_PASSWORD");
const db = drizzle(neon(DATABASE_URL), { schema });
const [c] = await db.insert(schema.companies).values({ name: SEED_COMPANY }).returning();
await db.insert(schema.users).values({ companyId: c.id, email: SEED_EMAIL.toLowerCase(), name: SEED_NAME, role: "admin", passwordHash: await bcrypt.hash(SEED_PASSWORD, 10) });
await db.insert(schema.lookups).values(["مكة", "المدينة المنورة", "جدة", "الرياض"].map((name) => ({ companyId: c.id, kind: "city" as const, name })));
console.log("seeded company", c.id);
