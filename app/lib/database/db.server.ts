import { getDatabaseBinding } from "@workers/shared/bindings";
import { drizzle } from "drizzle-orm/d1";
import { env } from "~/lib/env.server";
import * as schema from "./schema";

export const db = drizzle(getDatabaseBinding(), {
  schema,
  logger: env.ENVIRONMENT === "development",
});
