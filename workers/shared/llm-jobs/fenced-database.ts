import { and, getTableColumns, is, SQL, sql } from "drizzle-orm";
import type { AnySQLiteTable } from "drizzle-orm/sqlite-core";
import type { getWorkerDb } from "../database";
import { executionFence } from "./execution-fence";
import type { LlmJobWriteGuard } from "./types";

type WorkerDb = ReturnType<typeof getWorkerDb>;

/** A claim-scoped database for legacy generation code. Every ordinary mutation
 * embeds ownership in its SQL statement. Reads retain the normal database API.
 * Keep canonical transitions on the unscoped database: they own their own CAS.
 * Raw SQL and batch callers must supply already-fenced statements. */
export function fenceExecutionDatabase(
  db: WorkerDb,
  guard: LlmJobWriteGuard,
): WorkerDb {
  const fence = executionFence(guard)!;
  function updateBuilder<T extends object>(builder: T): T {
    return new Proxy(builder, {
      get(target, key, receiver) {
        const method = Reflect.get(target, key, receiver);
        if (key === "set" && typeof method === "function")
          return (values: unknown) =>
            updateBuilder(method.call(target, values).where(fence));
        if (key === "where" && typeof method === "function")
          return (condition: SQL | undefined) =>
            updateBuilder(method.call(target, and(condition, fence)));
        return typeof method === "function" ? method.bind(target) : method;
      },
    });
  }
  return new Proxy(db, {
    get(target, key, receiver) {
      if (key === "update")
        return (table: AnySQLiteTable) => updateBuilder(target.update(table));
      if (key === "delete")
        return (table: AnySQLiteTable) =>
          updateBuilder(target.delete(table).where(fence));
      if (key === "insert")
        return (table: AnySQLiteTable) => {
          const builder = target.insert(table);
          return new Proxy(builder, {
            get(insert, property, insertReceiver) {
              if (property !== "values")
                return Reflect.get(insert, property, insertReceiver);
              return (
                input: Record<string, unknown> | Record<string, unknown>[],
              ) => {
                const rows = Array.isArray(input) ? input : [input];
                if (!rows.length)
                  throw new Error("Cannot insert an empty result set");
                const columns = Object.entries(getTableColumns(table)).filter(
                  ([, column]) => !column.generated,
                );
                const selects = rows.map((row) => {
                  const values = columns.map(([name, column]) => {
                    const value =
                      row[name] ??
                      (row[name] === null
                        ? null
                        : (column.defaultFn?.() ??
                          column.default ??
                          column.onUpdateFn?.() ??
                          null));
                    return is(value, SQL) ? value : sql.param(value, column);
                  });
                  return sql`SELECT ${sql.join(values, sql`, `)} WHERE ${fence}`;
                });
                // INSERT ... SELECT ... WHERE also fences the initial insert,
                // unlike an upsert's setWhere which only protects conflicts.
                return insert.select(sql.join(selects, sql` UNION ALL `));
              };
            },
          });
        };
      const value = Reflect.get(target, key, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
