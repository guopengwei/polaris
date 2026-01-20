import { describe, expect, it } from "vitest";

import routes from "../app/routes";

describe("route config", () => {
  it("includes patient Explore route", () => {
    expect(JSON.stringify(routes)).toContain("routes/dashboard/explore.tsx");
  });

  it("includes text size preference API route", () => {
    expect(JSON.stringify(routes)).toContain("routes/api/text-size.ts");
  });

  it("includes patient-safe UX analytics endpoints", () => {
    const json = JSON.stringify(routes);
    expect(json).toContain("routes/api/ux.events.ts");
    expect(json).toContain("routes/api/ux.feedback.ts");
  });
});
