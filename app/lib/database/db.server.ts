import { getDatabaseBinding } from "@workers/shared/bindings";
import { type DrizzleD1Database, drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export type Database = DrizzleD1Database<typeof schema>;
type DatabaseBinding = ReturnType<typeof getDatabaseBinding>;

let cachedDb: Database | null = null;
let cachedBinding: DatabaseBinding | null = null;

function createDatabase(binding: DatabaseBinding): Database {
  return drizzle(binding, { schema, logger: false });
}

function ensureDb(): Database {
  const binding = getDatabaseBinding();
  if (!cachedDb || binding !== cachedBinding) {
    cachedBinding = binding;
    cachedDb = createDatabase(binding);
  }

  return cachedDb;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, property, receiver) {
    const instance = ensureDb();
    const value = Reflect.get(instance, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
  has(_target, property) {
    return property in ensureDb();
  },
  ownKeys() {
    return Reflect.ownKeys(ensureDb() as object);
  },
  getOwnPropertyDescriptor(_target, property) {
    const instance = ensureDb();
    const descriptor = Reflect.getOwnPropertyDescriptor(
      instance as object,
      property,
    );
    if (descriptor) {
      descriptor.configurable = true;
    }
    return descriptor;
  },
});

/**
 * Set database logger based on environment
 * This needs to be called after env is available
 */
export function setDbLogger(enabled: boolean) {
  const instance = ensureDb();
  const configurableDb = instance as typeof instance & {
    config?: {
      logger?: boolean;
    };
  };

  if (configurableDb.config) {
    configurableDb.config.logger = enabled;
  }
}
