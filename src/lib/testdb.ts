import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { pushSchema } from "drizzle-kit/api";
import * as schema from "@/db/schema";
import { setDb, type DB } from "@/db";

/** In-memory Postgres with the real schema, installed as the app's db. */
export async function makeTestDb(): Promise<DB> {
  const client = new PGlite();
  const d = drizzle(client, { schema });
  const { apply } = await pushSchema(schema, d as any);
  await apply();
  setDb(d as unknown as DB);
  return d as unknown as DB;
}

export async function seedCompany(d: DB, name = "A") {
  const [c] = await d.insert(schema.companies).values({ name }).returning();
  return c.id;
}
