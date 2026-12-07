import { and, eq, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/** Company scoping: AND `company_id = companyId` into any query. */
export function scoped(companyId: string) {
  return {
    eq: (col: AnyPgColumn) => eq(col, companyId),
    and: (companyCol: AnyPgColumn, ...extra: (SQL | undefined)[]) => and(eq(companyCol, companyId), ...extra),
  };
}
