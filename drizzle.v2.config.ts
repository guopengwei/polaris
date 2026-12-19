import type { Config } from "drizzle-kit";

export default {
  out: "./drizzle/v2",
  schema: [
    "./app/lib/database/v2/schema.ts",
    "./app/lib/database/v2/circle.ts",
    "./app/lib/database/v2/invitations.ts",
    "./app/lib/database/v2/staff-access.ts",
    "./app/lib/database/v2/backup.ts",
    "./app/lib/database/v2/visit-sharing.ts",
    "./app/lib/database/v2/helper-support.ts",
    "./app/lib/database/v2/guides.ts",
    "./app/lib/database/v2/delivery.ts",
    "./app/lib/database/v2/recovery.ts",
    "./app/lib/database/v2/trial-review.ts",
    "./app/lib/database/v2/clinical-insights.ts",
  ],
  dialect: "sqlite",
} satisfies Config;
