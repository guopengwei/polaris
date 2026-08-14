import { describe, expect, it } from "vitest";

import { resolveAuthUserData } from "~/hooks/use-auth-user";

describe("authenticated user loader resolution", () => {
  const dashboardData = { user: { id: "patient-1", role: "patient" } };
  const adminData = { user: { id: "admin-1", role: "admin" } };

  it("uses dashboard layout data on authenticated dashboard routes", () => {
    expect(resolveAuthUserData(dashboardData, undefined)).toBe(dashboardData);
  });

  it("falls back to admin layout data on admin routes", () => {
    expect(resolveAuthUserData(undefined, adminData)).toBe(adminData);
  });

  it("fails closed outside an authenticated shell", () => {
    expect(() => resolveAuthUserData(undefined, undefined)).toThrow(
      "No user data found.",
    );
  });
});
