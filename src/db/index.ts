import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

let override: DB | undefined;
let real: DB | undefined;

/** Tests install an in-memory database here. */
export function setDb(d: DB | undefined) { override = d; }

function get(): DB {
  if (override) return override;
  if (!real) real = drizzle(neon(process.env.HAJJ_DATABASE_URL!), { schema }) as unknown as DB;
  return real;
}

export const db: DB = new Proxy({} as DB, {
  get: (_t, p) => {
    const d = get() as any;
    const v = d[p];
    return typeof v === "function" ? v.bind(d) : v;
  },
});
