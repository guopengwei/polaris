import { getDatabaseBinding } from "@workers/shared/bindings";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

// Create db instance without eagerly accessing env
export const db = drizzle(getDatabaseBinding(), {
  schema,
  logger: false, // Will be set dynamically based on environment
});

/**
 * Set database logger based on environment
 * This needs to be called after env is available
 */
export function setDbLogger(enabled: boolean) {
  const configurableDb = db as typeof db & {
    config?: {
      logger?: boolean;
    };
  };

  if (configurableDb.config) {
    configurableDb.config.logger = enabled;
  }
}
