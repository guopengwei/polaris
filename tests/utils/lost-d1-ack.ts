import { vi } from "vitest";

// Run the actual SQL against the migrated test database, then drop one reply.
export function loseAcknowledgement(db: D1Database, pattern: RegExp) {
  const prepare = db.prepare.bind(db);
  const lost = vi.fn();
  const spy = vi.spyOn(db, "prepare").mockImplementation((query) => {
    const statement = prepare(query);
    if (!pattern.test(query)) return statement;
    const bind = statement.bind.bind(statement);
    statement.bind = (...params) => {
      const bound = bind(...params);
      return new Proxy(bound, {
        get(target, key) {
          const fn = Reflect.get(target, key);
          if (typeof fn !== "function") return fn;
          return async (...args: unknown[]) => {
            const result = await Reflect.apply(fn, target, args);
            if (!lost.mock.calls.length) {
              lost();
              throw new Error("synthetic lost D1 acknowledgement");
            }
            return result;
          };
        },
      });
    };
    return statement;
  });
  return { lost, restore: () => spy.mockRestore() };
}
