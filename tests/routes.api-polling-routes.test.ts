import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

describe("API poll route registration", () => {
  it("registers the report PDF polling endpoint", () => {
    const routesConfig = readFileSync(
      resolve(process.cwd(), "app/routes.ts"),
      "utf8",
    );

    expect(routesConfig).toContain(
      'route("poll/report-pdfs", "routes/api/poll.report-pdfs.ts")',
    );
    expect(routesConfig).toContain(
      'route(\n    "reports/:reportType/:reportId/pdf/retry",',
    );
  });

  it("registers the explore polling endpoint", () => {
    const routesConfig = readFileSync(
      resolve(process.cwd(), "app/routes.ts"),
      "utf8",
    );

    expect(routesConfig).toContain(
      'route("poll/explore-jobs", "routes/api/poll.explore-jobs.ts")',
    );
  });
});
